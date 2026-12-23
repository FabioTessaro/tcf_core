"""Data-subject requests (guide 305, SEC-PRIV-004): find a person's data across the installed
apps through their inventories, export it, erase it.

A subject is a User (an employee or an external contact) or a Party that is a person. The
service does no permission check: the feature that offers it to people (the governance app's
Data Protection Officer screens) checks who may ask. Every export and erasure is audited.

Erasure follows each doctype's declaration: deleted, anonymised, or retained for its reason.
A record under legal hold is never changed (SEC-REC-004); a record other records link to, or a
controlled record (SEC-REC-005), is anonymised instead of deleted (SEC-PRIV-004:
anonymisation where deletion is not possible). The audit trail is retained: it is immutable
and kept for its retention period (SEC-AUD-004). An erased account is renamed to a pseudonym
and its erasure is written to the ledger replayed after a restore (ADR 0009).
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from typing import Any, Literal

import frappe
from frappe.model.document import Document
from frappe.utils import now_datetime
from frappe.utils.global_search import update_global_search
from pydantic import BaseModel, ConfigDict, Field

from tcf_core.audit import service as audit
from tcf_core.privacy import inventory as inventories
from tcf_core.privacy import ledger, restriction
from tcf_core.privacy.account import pseudonymise
from tcf_core.privacy.declarations import Inventory, Subject
from tcf_core.privacy.errors import PrivacyErrors
from tcf_core.privacy.inventory import TEXT_TYPES, DoctypeInfo
from tcf_core.privacy.redaction import REDACTED
from tcf_core.records import service as records
from tcf_core.records.retention import is_declared

# What anonymisation writes in a mandatory text field; optional fields are emptied.
ANONYMISED = "anonymised"

Outcome = Literal["deleted", "anonymised", "retained", "held", "blocked"]


class DataSubject(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    kind: Subject
    id: str = Field(min_length=1, max_length=140)  # the User's or the Party's name


class Located(BaseModel):
    """A record holding the subject's personal data."""

    model_config = ConfigDict(frozen=True)
    app: str
    doctype: str
    name: str
    fields: list[str]  # the record's personal fields
    # For a child-table row: the record it belongs to.
    parent_doctype: str | None = None
    parent: str | None = None


class Erased(BaseModel):
    model_config = ConfigDict(frozen=True)
    doctype: str
    name: str
    outcome: Outcome
    reason: str | None = None


def apps() -> list[str]:
    """The installed platform apps: those declaring `core_sdk_version` (SYS-DEP-002). Frappe
    and third-party apps declare no inventories."""
    return [
        a for a in frappe.get_installed_apps() if frappe.get_hooks("core_sdk_version", app_name=a)
    ]


def _declared() -> list[tuple[DoctypeInfo, Inventory]]:
    return [
        (entry.doctype, entry.inventory)
        for app in apps()
        for entry in inventories.declared(app)
        if entry.inventory is not None and not entry.doctype.issingle
    ]


def locate(subject: DataSubject) -> list[Located]:
    """Every record of the installed apps that holds SUBJECT's personal data."""
    found: list[Located] = []
    for info, inv in _declared():
        fields = list(inv.fields)
        names: set[str] = set()
        # A Party that is a person, or the User account itself.
        if inv.subject == subject.kind and frappe.db.exists(info.name, subject.id):
            names.add(subject.id)
        for field in inv.subject_fields(subject.kind):
            # perm-bypass: the requests feature decides who may ask (SEC-PRIV-004).
            if info.istable:
                rows = frappe.get_all(
                    info.name,
                    filters={field: subject.id},
                    fields=["name", "parent", "parenttype"],
                )
                found += [
                    Located(
                        app=info.app,
                        doctype=info.name,
                        name=row.name,
                        fields=fields,
                        parent_doctype=row.parenttype,
                        parent=row.parent,
                    )
                    for row in rows
                ]
            else:
                # perm-bypass: as above, the requests feature decides who may ask.
                names.update(frappe.get_all(info.name, filters={field: subject.id}, pluck="name"))
        found += [
            Located(app=info.app, doctype=info.name, name=name, fields=fields)
            for name in sorted(names)
        ]
    return found


def export(subject: DataSubject, reason: str | None = None) -> dict[str, Any]:
    """SUBJECT's personal data, for access and portability requests: per doctype, each
    record's personal fields and those of its child rows, other people's ids redacted; the
    files attached to those records (listed, not their content); for a user, the audit
    events of their own actions. The export is audited as a read."""
    by_doctype: dict[str, list[dict[str, Any]]] = {}
    found = locate(subject)
    for located in found:
        by_doctype.setdefault(located.doctype, []).append(_values(located, subject))
    files = attachments(found)
    events = _audit_events(subject)
    audit.record(
        "personal_data_exported",
        category="read",
        reason=reason,
        data={"subject": subject.kind, "records": _counts(by_doctype), "files": len(files)},
    )
    return {
        "subject": subject.model_dump(),
        "generated_on": str(now_datetime()),
        "records": by_doctype,
        "files": files,
        "audit_events": events,
    }


def attachments(found: list[Located]) -> list[dict[str, Any]]:
    """The files attached to the records FOUND (not to child rows): their content may hold
    personal data the inventories cannot see, so the Data Protection Officer decides."""
    records = sorted({(r.doctype, r.name) for r in found if r.parent is None})
    result: list[dict[str, Any]] = []
    for doctype, name in records:
        # perm-bypass: the requests feature decides who may ask (SEC-PRIV-004).
        rows = frappe.get_all(
            "File",
            filters={"attached_to_doctype": doctype, "attached_to_name": name, "is_folder": 0},
            fields=["name", "file_name", "file_size", "attached_to_field", "creation"],
            order_by="creation asc",
        )
        result += [
            {
                "file": row.name,
                "file_name": row.file_name,
                "size": row.file_size,
                "doctype": doctype,
                "record": name,
                "field": row.attached_to_field,
                "uploaded_on": str(row.creation),
            }
            for row in rows
        ]
    return result


def _audit_events(subject: DataSubject) -> list[dict[str, Any]]:
    """What the user did, as the audit trail recorded it: not its changes or data, which may
    hold other people's data."""
    if subject.kind != "user":
        return []
    # perm-bypass: as above.
    rows = frappe.get_all(
        "Audit Event",
        filters={"user": subject.id},
        fields=["timestamp", "event", "category", "channel", "ref_doctype", "ref_name", "ip"],
        order_by="timestamp asc",
    )
    return [{k: (str(v) if v is not None else None) for k, v in row.items()} for row in rows]


def _values(located: Located, subject: DataSubject | None = None) -> dict[str, Any]:
    doc = frappe.get_doc(located.parent_doctype or located.doctype, located.parent or located.name)
    row = doc if located.parent is None else _row(doc, located)
    inv = inventories.inventory(located.app, located.doctype)
    values: dict[str, Any] = {"name": located.name}
    values.update(_redacted(row, located.fields, inv, subject))
    if located.parent is not None:
        values["parent"] = {"doctype": located.parent_doctype, "name": located.parent}
        return values
    for table_field, child, child_inv in _child_inventories(doc):
        rows = [
            _redacted(r, list(child_inv.fields), child_inv, subject)
            for r in doc.get(table_field) or []
        ]
        if rows:
            values[table_field] = {"doctype": child, "rows": rows}
    return values


def _redacted(
    row: Any, fields: list[str], inv: Inventory | None, subject: DataSubject | None
) -> dict[str, Any]:
    """ROW's FIELDS; a field naming another user, or another party that is a person, is
    redacted: the export is the subject's, not theirs (GDPR Art. 15(4))."""
    values = {field: row.get(field) for field in fields}
    if inv is None or subject is None:
        return values
    for field, declared in inv.fields.items():
        value = values.get(field)
        if not value or not declared.subject or field not in values:
            continue
        if declared.subject == subject.kind and value == subject.id:
            continue
        if declared.subject == "user" or _is_person(str(value)):
            values[field] = REDACTED
    return values


def _is_person(party: str) -> bool:
    return bool(frappe.db.get_value("Party", party, "kind") == "Person")


def _row(doc: Document, located: Located) -> Document:
    for df in doc.meta.get_table_fields():
        for row in doc.get(df.fieldname) or []:
            if row.name == located.name:
                return row
    raise frappe.DoesNotExistError(located.doctype, located.name)


def _child_inventories(doc: Document) -> list[tuple[str, str, Inventory]]:
    found = []
    app = frappe.local.module_app.get(frappe.scrub(doc.meta.module or ""))
    for df in doc.meta.get_table_fields():
        child_app = frappe.local.module_app.get(
            frappe.scrub(frappe.get_meta(df.options).module or "")
        )
        if (child_app or app) not in apps():
            continue  # Frappe's own child tables: no inventories
        inv = inventories.inventory(child_app or app or "", df.options)
        if inv is not None:
            found.append((df.fieldname, df.options, inv))
    return found


def erase(
    subject: DataSubject,
    reason: str,
    files: Sequence[str] = (),
    exempt: Mapping[str, str] | None = None,
) -> list[Erased]:
    """Erase SUBJECT's personal data as each doctype declares (SEC-PRIV-004) and audit the
    request with its REASON; return what happened to each record. FILES: the attached files
    (from `attachments`) the Data Protection Officer chose to delete. EXEMPT: records the
    officer keeps, as `"<doctype>/<name>"` → why (legal claims, other people's rights): they
    are retained, child rows with their record.

    An active restriction of processing ends first (erasure overrides it). An erased account
    is renamed to a pseudonym (`account.py`). Erasing again finds nothing left: the call is
    idempotent. The audit event carries the subject's ledger key (`ledger.py`)."""
    _check_erasable(subject)
    saved = frappe.flags.tcf_privacy_erasing
    frappe.flags.tcf_privacy_erasing = True
    try:
        restriction.end(subject.kind, subject.id, reason)
        kept = exempt or {}
        results = [
            _exempted(located, kept) or _erase(located, reason) for located in locate(subject)
        ]
        results += [_erase_file(name) for name in files]
        account = next((r for r in results if r.doctype == "User" and r.name == subject.id), None)
        if account is not None and account.outcome == "anonymised":
            pseudonymise(subject.id)
    finally:
        frappe.flags.tcf_privacy_erasing = saved
    audit.record(
        ledger.ERASED_EVENT,
        category="action",
        reason=reason,
        data={
            "subject": subject.kind,
            "subject_key": ledger.key(subject.kind, subject.id),
            "outcomes": _counts({o: [r for r in results if r.outcome == o] for o in _OUTCOMES}),
        },
    )
    return results


def _exempted(located: Located, exempt: Mapping[str, str]) -> Erased | None:
    key = f"{located.parent_doctype or located.doctype}/{located.parent or located.name}"
    if key not in exempt:
        return None
    return Erased(
        doctype=located.doctype, name=located.name, outcome="retained", reason=exempt[key]
    )


def _check_erasable(subject: DataSubject) -> None:
    """Refuse erasing a standard account or the last enabled System Manager: the site would
    be left without anyone to administer it."""
    if subject.kind != "user":
        return
    if subject.id in frappe.STANDARD_USERS:
        raise PrivacyErrors.STANDARD_ACCOUNT()
    if not frappe.db.get_value("User", subject.id, "enabled"):
        return
    if "System Manager" not in frappe.get_roles(subject.id):
        return
    # perm-bypass: counting the administrators, for no other use.
    others = frappe.get_all(
        "Has Role",
        filters={
            "role": "System Manager",
            "parenttype": "User",
            "parent": ["not in", [subject.id, *frappe.STANDARD_USERS]],
        },
        pluck="parent",
    )
    if not frappe.db.count("User", {"name": ["in", others or [""]], "enabled": 1}):
        raise PrivacyErrors.LAST_SYSTEM_MANAGER()


def _erase_file(name: str) -> Erased:
    if not frappe.db.exists("File", name):
        return Erased(doctype="File", name=name, outcome="deleted")  # already gone
    doc = frappe.get_doc("File", name)
    if records.on_hold(doc):
        return Erased(doctype="File", name=name, outcome="held")
    if doc.get("immutable"):
        return Erased(
            doctype="File",
            name=name,
            outcome="retained",
            reason="An immutable file is removed only by disposition (SEC-REC-005)",
        )
    # perm-bypass: the requests feature decides who may erase (SEC-PRIV-004).
    frappe.delete_doc("File", name, ignore_permissions=True)
    return Erased(doctype="File", name=name, outcome="deleted")


_OUTCOMES = ("deleted", "anonymised", "retained", "held", "blocked")


def _counts(groups: dict[str, list[Any]]) -> dict[str, int]:
    return {key: len(items) for key, items in sorted(groups.items()) if items}


def _erase(located: Located, reason: str) -> Erased:
    inv = inventories.inventory(located.app, located.doctype)
    if inv is None:  # located from the inventories, so never
        raise RuntimeError(f"{located.doctype} has no inventory")
    parent = frappe.get_doc(
        located.parent_doctype or located.doctype, located.parent or located.name
    )
    if records.on_hold(parent):
        return Erased(doctype=located.doctype, name=located.name, outcome="held")
    if located.parent is not None:
        # A row found on its own (its field names the subject): anonymised, its record stays.
        return _anonymise(parent, located, reason, rows_only=True)
    if inv.erasure == "retain":
        return Erased(
            doctype=located.doctype,
            name=located.name,
            outcome="retained",
            reason=inv.erasure_reason,
        )
    if inv.erasure == "delete" and is_declared(parent):
        # A controlled record is never deleted (SEC-REC-005): anonymised instead.
        return _anonymise(parent, located, reason)
    if inv.erasure == "delete":
        savepoint = "privacy_erase"
        frappe.db.savepoint(savepoint)
        try:
            # perm-bypass: the requests feature decides who may ask (SEC-PRIV-004).
            frappe.delete_doc(located.doctype, located.name, ignore_permissions=True)
        except frappe.LinkExistsError:
            frappe.db.rollback(save_point=savepoint)
            return _anonymise(parent, located, reason)
        return Erased(doctype=located.doctype, name=located.name, outcome="deleted")
    return _anonymise(parent, located, reason)


def _anonymise(doc: Document, located: Located, reason: str, rows_only: bool = False) -> Erased:
    """Empty or replace the personal fields of DOC (or only of the LOCATED row) and of its
    child rows, without keeping the old values anywhere: written directly, so the audit diff
    never stores them, and recorded as one event naming only the fields."""
    changed: dict[str, list[str]] = {}
    if rows_only:
        targets = [(_row(doc, located), located.fields)]
    else:
        inv = inventories.inventory(located.app, located.doctype)
        if inv is None:
            raise RuntimeError(f"{located.doctype} has no inventory")
        targets = [(doc, list(inv.fields))]
        for table_field, _child, child_inv in _child_inventories(doc):
            targets += [(row, list(child_inv.fields)) for row in doc.get(table_field) or []]
    # Every value first: a mandatory field that cannot be anonymised changes nothing at all.
    writes = []
    for target, fields in targets:
        values = {}
        for field in fields:
            df = target.meta.get_field(field)
            if df is None or target.get(field) in (None, ""):
                continue
            if df.reqd and df.fieldtype not in TEXT_TYPES:
                return Erased(
                    doctype=located.doctype,
                    name=located.name,
                    outcome="blocked",
                    reason=f"{target.doctype}.{field} is mandatory and cannot be anonymised",
                )
            values[field] = _anonymised(df.fieldtype, bool(df.reqd))
        if values:
            writes.append((target, values))
    for target, values in writes:
        frappe.db.set_value(target.doctype, target.name, values, update_modified=True)
        changed.setdefault(target.doctype, []).extend(values)
    for target, _values in writes:
        _refresh_search(target)
    if doc.doctype == "User" and not rows_only:
        _close_account(str(doc.name))
    audit.record(
        "personal_data_anonymised",
        category="data",
        doc=doc,
        reason=reason,
        data={"fields": {k: sorted(set(v)) for k, v in sorted(changed.items())}},
    )
    return Erased(doctype=located.doctype, name=located.name, outcome="anonymised")


def _refresh_search(target: Document) -> None:
    """Frappe's global search keeps a copy of searchable fields: written directly above, so
    renewed here."""
    if target.meta.istable:
        return
    frappe.db.delete("__global_search", {"doctype": target.doctype, "name": target.name})
    update_global_search(frappe.get_doc(target.doctype, target.name))


def _close_account(user: str) -> None:
    """An erased account (SEC-PRIV-004): disabled, its API key removed, its sessions ended. Its
    id stays, because the audit trail names it (SEC-AUD-004)."""
    from frappe.sessions import clear_sessions

    frappe.db.set_value(
        "User", user, {"enabled": 0, "api_key": None, "api_secret": None}, update_modified=True
    )
    clear_sessions(user, force=True)


def _anonymised(fieldtype: str, reqd: bool) -> Any:
    if not reqd:
        return None
    if fieldtype == "JSON":
        return "{}"
    return f"{ANONYMISED}-{frappe.generate_hash(length=8)}"
