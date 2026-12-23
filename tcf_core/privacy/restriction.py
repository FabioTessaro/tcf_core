"""Restriction of processing (GDPR Art. 18, SEC-PRIV-004; ADR 0009).

While a person's processing is restricted, their records are kept but:

- left out of lists, link fields, reports and search for everyone but the Data Protection
  Officer (`query_conditions`, wired on every doctype, and `hidden` for the lists that read
  without permissions);
- not served to the integration API (`has_permission`, on every doctype);
- read-only for everyone but the Data Protection Officer (`guard`, validate and on_trash);
- never the subject of an e-mail, and no e-mail goes to the person (`filter_email`), except
  the notice that the restriction will be lifted (`notice`).

The records are those `locate` finds when the restriction starts, but for the records of the
doctype that asked for it (the person's requests, which they follow); records created or
changed for the person later join it (`follow`). Lifting a restriction needs the person to
have been told first (Art. 18(3)); erasure ends it without notice (`end`), since the person
asked for more. The service does no permission check: the feature that offers it (the
governance app's data-subject requests) decides who may ask.
"""

from __future__ import annotations

from collections.abc import Iterator
from contextlib import contextmanager
from datetime import datetime
from typing import Any

import frappe
from frappe.model.document import Document
from frappe.utils import now_datetime

from tcf_core.audit import service as audit
from tcf_core.privacy.constants import (
    ACTIVE,
    LIFTED,
    NEVER_RESTRICTED,
    PROCESSING_RESTRICTION,
    RESTRICTED_CACHE_KEY,
    RESTRICTED_RECORD,
)
from tcf_core.privacy.errors import PrivacyErrors
from tcf_core.sdk.roles import DATA_PROTECTION_OFFICER

EMAIL_QUEUE = "Email Queue"


# --- What is restricted ------------------------------------------------------------------


def _state() -> dict[str, Any]:
    """{"records": {doctype: [names]}, "subjects": [[kind, id, restriction]]} (cached).
    Nothing during installs and migrations, whose patches run before the doctype exists."""
    if frappe.flags.in_install or frappe.flags.in_migrate or frappe.flags.in_patch:
        return {"records": {}, "subjects": [], "requests": []}
    found: dict[str, Any] = frappe.cache.get_value(RESTRICTED_CACHE_KEY, generator=_load)
    return found


def _load() -> dict[str, Any]:
    # perm-bypass: restrictions bind every user, whether or not they may read them.
    active = frappe.get_all(
        PROCESSING_RESTRICTION,
        filters={"status": ACTIVE},
        fields=["name", "subject_kind", "user", "party", "reference_doctype"],
    )
    if not active:
        return {"records": {}, "subjects": [], "requests": []}
    # perm-bypass: as above.
    rows = frappe.get_all(
        RESTRICTED_RECORD,
        filters={"parenttype": PROCESSING_RESTRICTION, "parent": ["in", [r.name for r in active]]},
        fields=["ref_doctype", "ref_name"],
    )
    records: dict[str, list[str]] = {}
    for row in rows:
        records.setdefault(row.ref_doctype, []).append(row.ref_name)
    subjects = [
        [r.subject_kind, r.user if r.subject_kind == "user" else r.party, r.name] for r in active
    ]
    return {
        "records": {k: sorted(set(v)) for k, v in records.items()},
        "subjects": subjects,
        "requests": sorted({r.reference_doctype for r in active if r.reference_doctype}),
    }


def clear_cache() -> None:
    frappe.cache.delete_value(RESTRICTED_CACHE_KEY)


def _changed() -> None:
    """The restrictions changed in this transaction: the cache is cleared now, and again if
    the transaction rolls back (the cache is not transactional)."""
    clear_cache()
    frappe.db.after_rollback.add(clear_cache)


def is_restricted(doctype: str, name: str) -> bool:
    """Whether the record DOCTYPE NAME is under an active restriction."""
    return name in _state()["records"].get(doctype, ())


def hidden(doctype: str, user: str | None = None) -> list[str]:
    """The names of DOCTYPE's records USER (default: the session's) may not list: for list
    endpoints that read without permissions (`sdk.pagination.ListSpec`)."""
    if _exempt(user):
        return []
    return list(_state()["records"].get(doctype, ()))


def restriction_of(kind: str, subject_id: str) -> str | None:
    """The active restriction of the subject, if any."""
    for subject_kind, sid, name in _state()["subjects"]:
        if subject_kind == kind and sid == subject_id:
            return str(name)
    return None


def _exempt(user: str | None = None) -> bool:
    user = user or frappe.session.user
    return DATA_PROTECTION_OFFICER in frappe.get_roles(user)


def _skipped() -> bool:
    flags = frappe.flags
    return bool(flags.in_install or flags.in_migrate or flags.in_patch or flags.tcf_privacy_erasing)


# --- Start and end -----------------------------------------------------------------------


def restrict(
    kind: str,
    subject_id: str,
    reason: str,
    *,
    reference_doctype: str | None = None,
    reference_name: str | None = None,
) -> str:
    """Restrict the processing of the subject's data; the restriction's name."""
    from tcf_core.privacy.service import DataSubject, locate

    if restriction_of(kind, subject_id):
        raise PrivacyErrors.ALREADY_RESTRICTED()
    subject = DataSubject(kind=kind, id=subject_id)  # type: ignore[arg-type]
    if not frappe.db.exists("User" if kind == "user" else "Party", subject_id):
        raise PrivacyErrors.SUBJECT_NOT_FOUND()
    records = sorted(
        {
            (r.parent_doctype or r.doctype, r.parent or r.name)
            for r in locate(subject)
            if (r.parent_doctype or r.doctype) not in {*NEVER_RESTRICTED, reference_doctype}
        }
    )
    doc = frappe.get_doc(
        {
            "doctype": PROCESSING_RESTRICTION,
            "subject_kind": kind,
            "user": subject_id if kind == "user" else None,
            "party": subject_id if kind == "party" else None,
            "status": ACTIVE,
            "reason": reason,
            "reference_doctype": reference_doctype,
            "reference_name": reference_name,
            "started_on": now_datetime(),
            "started_by": frappe.session.user,
            "records": [{"ref_doctype": dt, "ref_name": name} for dt, name in records],
        }
    )
    # perm-bypass: the requests feature decides who may restrict (SEC-PRIV-004).
    doc.insert(ignore_permissions=True)
    _changed()
    audit.record(
        "processing_restricted",
        category="action",
        doc=doc,
        reason=reason,
        data={"subject": kind, "records": len(records)},
    )
    return str(doc.name)


def lift(kind: str, subject_id: str, reason: str, *, notified_on: datetime | None) -> None:
    """Lift the subject's restriction. NOTIFIED_ON: when the person was told it would be
    lifted (GDPR Art. 18(3)); required."""
    if notified_on is None:
        raise PrivacyErrors.NOTICE_REQUIRED()
    _finish(kind, subject_id, reason, notified_on=notified_on, event="processing_unrestricted")


def end(kind: str, subject_id: str, reason: str) -> None:
    """End the subject's restriction because their data is being erased; no notice."""
    if restriction_of(kind, subject_id):
        _finish(kind, subject_id, reason, notified_on=None, event="processing_restriction_ended")


def _finish(
    kind: str, subject_id: str, reason: str, *, notified_on: datetime | None, event: str
) -> None:
    name = restriction_of(kind, subject_id)
    if name is None:
        raise PrivacyErrors.NOT_RESTRICTED()
    values = {
        "status": LIFTED,
        "lifted_on": now_datetime(),
        "lifted_by": frappe.session.user,
        "lift_reason": reason,
        "notified_on": notified_on,
    }
    frappe.db.set_value(PROCESSING_RESTRICTION, name, values, update_modified=True)
    _changed()
    audit.record(
        event,
        category="action",
        doc=frappe.get_doc(PROCESSING_RESTRICTION, name),
        reason=reason,
        data={"subject": kind},
    )


# --- Enforcement (hooks) -----------------------------------------------------------------


def query_conditions(user: str | None = None, doctype: str | None = None) -> str:
    """`permission_query_conditions` of every doctype: leave restricted records out of lists,
    link fields, reports and search, except for the Data Protection Officer."""
    if not doctype:
        return ""
    names = _state()["records"].get(doctype)
    if not names or _exempt(user):
        return ""
    escaped = ", ".join(frappe.db.escape(n) for n in names)
    return f"`tab{doctype}`.`name` not in ({escaped})"


def has_permission(
    doc: Any, ptype: str | None = None, user: str | None = None, debug: bool = False
) -> bool:
    """`has_permission` of every doctype: a restricted record is not served to the
    integration API (SEC-PRIV-004)."""
    if isinstance(doc, str) or doc is None or not getattr(doc, "name", None):
        return True
    if not is_restricted(doc.doctype, str(doc.name)):
        return True
    return audit.channel() != "integration"


def guard(doc: Document, method: str | None = None) -> None:
    """doc_events `validate` and `on_trash` of every doctype: a restricted record is
    read-only, except for the Data Protection Officer."""
    if _skipped() or doc.doctype in NEVER_RESTRICTED or doc.is_new():
        return
    if is_restricted(doc.doctype, str(doc.name)) and not _exempt():
        raise PrivacyErrors.RESTRICTED()


def follow(doc: Document, method: str | None = None) -> None:
    """doc_events `on_update` of every doctype: a record saved with a restricted person's data
    joins their restriction."""
    state = _state()
    subjects = state["subjects"]
    if not subjects or _skipped() or doc.doctype in NEVER_RESTRICTED or doc.meta.istable:
        return
    if doc.doctype in state["requests"]:
        return  # the requests themselves: the person follows them
    if is_restricted(doc.doctype, str(doc.name)):
        return
    for kind, subject_id, restriction in subjects:
        if _holds(doc, kind, subject_id):
            if not frappe.db.exists(PROCESSING_RESTRICTION, restriction):
                clear_cache()  # a restriction rolled back in another request
                return
            parent = frappe.get_doc(PROCESSING_RESTRICTION, restriction)
            # perm-bypass: the restriction follows the person's data, whoever saves it.
            frappe.get_doc(
                {
                    "doctype": RESTRICTED_RECORD,
                    "parenttype": PROCESSING_RESTRICTION,
                    "parentfield": "records",
                    "parent": parent.name,
                    "idx": len(parent.records) + 1,
                    "ref_doctype": doc.doctype,
                    "ref_name": doc.name,
                }
            ).db_insert()
            _changed()
            return


def _holds(doc: Document, kind: str, subject_id: str) -> bool:
    from tcf_core.privacy import inventory as inventories
    from tcf_core.privacy.service import _child_inventories

    app = frappe.local.module_app.get(frappe.scrub(doc.meta.module or ""))
    inv = inventories.inventory(app, doc.doctype) if app else None
    if inv is None:
        return False
    if inv.subject == kind and str(doc.name) == subject_id:
        return True
    if any(doc.get(f) == subject_id for f in inv.subject_fields(kind)):  # type: ignore[arg-type]
        return True
    for table_field, _child, child_inv in _child_inventories(doc):
        fields = child_inv.subject_fields(kind)  # type: ignore[arg-type]
        for row in doc.get(table_field) or []:
            if any(row.get(f) == subject_id for f in fields):
                return True
    return False


@contextmanager
def notice() -> Iterator[None]:
    """Send the notice that a restriction will be lifted (GDPR Art. 18(3)): e-mails queued
    inside reach the restricted person."""
    saved = frappe.flags.tcf_restriction_notice
    frappe.flags.tcf_restriction_notice = True
    try:
        yield
    finally:
        frappe.flags.tcf_restriction_notice = saved


def filter_email(doc: Document, method: str | None = None) -> None:
    """doc_events `before_insert` of Email Queue: no e-mail about a restricted record, none to
    a restricted person. An e-mail left with no recipient is not sent (status Error)."""
    state = _state()
    if not state["subjects"] or frappe.flags.tcf_restriction_notice:
        return
    reason = "Not sent: processing of the person's data is restricted (SEC-PRIV-004)"
    if doc.get("reference_doctype") and doc.get("reference_name"):
        if is_restricted(doc.reference_doctype, str(doc.reference_name)):
            doc.status = "Error"
            doc.error = reason
            return
    addresses = _restricted_addresses(state)
    if not addresses:
        return
    keep = [r for r in doc.get("recipients") or [] if (r.recipient or "").lower() not in addresses]
    if len(keep) == len(doc.get("recipients") or []):
        return
    if keep:
        doc.set("recipients", keep)
    else:
        doc.status = "Error"
        doc.error = reason


def _restricted_addresses(state: dict[str, Any]) -> set[str]:
    users = [sid for kind, sid, _name in state["subjects"] if kind == "user"]
    if not users:
        return set()
    # perm-bypass: the e-mail addresses of restricted accounts, for no other use.
    rows = frappe.get_all("User", filters={"name": ["in", users]}, fields=["name", "email"])
    return {v.lower() for row in rows for v in (row.name, row.email) if v}
