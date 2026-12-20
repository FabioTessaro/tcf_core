"""Data-subject requests (guide 305, SEC-PRIV-004): find a person's data across the installed
apps through their inventories, export it, erase it.

A subject is a User (an employee or an external contact) or a Party that is a person. The
service does no permission check: the feature that offers it to people (the governance app's
Data Protection Officer screens) checks who may ask. Every export and erasure is audited.

Erasure follows each doctype's declaration: deleted, anonymised, or retained for its reason.
A record under legal hold is never changed (SEC-REC-004); a record other records link to is
anonymised instead of deleted (SEC-PRIV-004: anonymisation where deletion is not possible).
The audit trail is retained: it is immutable and kept for its retention period (SEC-AUD-004).
"""

from __future__ import annotations

from typing import Any, Literal

import frappe
from frappe.model.document import Document
from pydantic import BaseModel, ConfigDict, Field

from tcf_core.audit import service as audit
from tcf_core.privacy import inventory as inventories
from tcf_core.privacy.declarations import Inventory, Subject
from tcf_core.privacy.inventory import TEXT_TYPES, DoctypeInfo
from tcf_core.records import service as records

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
    record's personal fields and those of its child rows. The export is audited as a read."""
    by_doctype: dict[str, list[dict[str, Any]]] = {}
    for located in locate(subject):
        by_doctype.setdefault(located.doctype, []).append(_values(located))
    audit.record(
        "personal_data_exported",
        category="read",
        reason=reason,
        data={"subject": subject.kind, "records": _counts(by_doctype)},
    )
    return {"subject": subject.model_dump(), "records": by_doctype}


def _values(located: Located) -> dict[str, Any]:
    doc = frappe.get_doc(located.parent_doctype or located.doctype, located.parent or located.name)
    row = doc if located.parent is None else _row(doc, located)
    values: dict[str, Any] = {"name": located.name}
    values.update({field: row.get(field) for field in located.fields})
    if located.parent is not None:
        values["parent"] = {"doctype": located.parent_doctype, "name": located.parent}
        return values
    for table_field, child, child_inv in _child_inventories(doc):
        rows = [
            {field: r.get(field) for field in child_inv.fields} for r in doc.get(table_field) or []
        ]
        if rows:
            values[table_field] = {"doctype": child, "rows": rows}
    return values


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


def erase(subject: DataSubject, reason: str) -> list[Erased]:
    """Erase SUBJECT's personal data as each doctype declares (SEC-PRIV-004) and audit the
    request with its REASON; return what happened to each record."""
    results: list[Erased] = []
    for located in locate(subject):
        results.append(_erase(located, reason))
    audit.record(
        "personal_data_erased",
        category="action",
        reason=reason,
        data={
            "subject": subject.kind,
            "outcomes": _counts({o: [r for r in results if r.outcome == o] for o in _OUTCOMES}),
        },
    )
    return results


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
