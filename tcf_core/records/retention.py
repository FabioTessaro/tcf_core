"""The retention declarations of the apps' doctypes (SEC-REC-001, 002, 005).

Read from code, like the personal-data inventories: the `RETENTION` of each module's
`constants.py`. Which doctypes hold business data is the audit's answer (SEC-AUD-001): every
doctype of an app that is neither a child table, a single, configuration
(`CONFIGURATION_DOCTYPES`) nor excluded from the audit (`AUDIT_EXCLUDED`).
"""

from __future__ import annotations

import importlib
from functools import cache
from typing import Any

import frappe

from tcf_core.privacy.inventory import DoctypeInfo, doctypes
from tcf_core.records.declarations import Retention


def constants(app: str, module: str) -> dict[str, Retention]:
    """The `RETENTION` of MODULE's `constants.py` in APP."""
    name = f"{app}.{module}.constants"
    try:
        found = importlib.import_module(name)
    except ModuleNotFoundError as exc:
        if exc.name not in (name, name.rsplit(".", 1)[0]):
            raise  # a broken import inside constants.py
        return {}
    return dict(getattr(found, "RETENTION", {}))


def holds_business_data(info: DoctypeInfo) -> bool:
    from tcf_core.audit.changes import declarations

    if info.istable or info.issingle:
        return False
    configuration, excluded = declarations(info.app, info.module)
    return info.name not in configuration and info.name not in excluded


def problems(app: str) -> list[str]:
    """What is wrong with APP's retention declarations: business doctypes declared nowhere,
    names that are not business doctypes of the module, `status` declarations on doctypes
    without a status field."""
    found: list[str] = []
    by_module: dict[str, list[DoctypeInfo]] = {}
    for info in doctypes(app):
        by_module.setdefault(info.module, []).append(info)
    for module, infos in sorted(by_module.items()):
        declared = constants(app, module)
        where = f"{app}.{module}.constants"
        business = {info.name: info for info in infos if holds_business_data(info)}
        for extra in sorted(set(declared) - set(business)):
            found.append(f"{where} declares the retention of {extra!r}, no business doctype")
        for name, info in sorted(business.items()):
            retention = declared.get(name)
            if retention is None:
                found.append(f"{name}: no retention declaration in {where} (SEC-REC-001)")
            elif retention.declared_at == "status" and "status" not in info.fields:
                found.append(f"{name}: declared at a status, but has no status field")
    return found


def declared(app: str) -> list[tuple[str, Retention]]:
    """APP's declarations: (doctype, retention), in a stable order."""
    modules = sorted({info.module for info in doctypes(app)})
    found = [
        (name, retention)
        for module in modules
        for name, retention in constants(app, module).items()
    ]
    return sorted(found, key=lambda pair: pair[0])


def classes(app: str) -> set[str]:
    """The retention classes APP's declarations name."""
    return {
        retention.retention_class
        for module in {info.module for info in doctypes(app)}
        for retention in constants(app, module).values()
    }


@cache
def retention_of(doctype: str) -> Retention | None:
    """DOCTYPE's declaration; None for a doctype that declares none (configuration, child
    tables, Frappe's doctypes). Doctypes are code: fixed for the life of the process."""
    meta = frappe.get_meta(doctype)
    app = frappe.local.module_app.get(frappe.scrub(meta.module or ""))
    if not app:
        return None
    return constants(app, frappe.scrub(meta.module or "")).get(doctype)


def is_declared(doc: Any) -> bool:
    """Whether DOC, as stored, is a controlled record (SEC-REC-002)."""
    retention = retention_of(doc.doctype)
    if retention is None or doc.is_new():
        return False
    if retention.declared_at == "creation":
        return True
    if retention.declared_at == "submit":
        return int(doc.get("docstatus") or 0) > 0
    if retention.declared_at == "status":
        return doc.get("status") in retention.states
    return False


def forget() -> None:
    """For tests: read the declarations again."""
    retention_of.cache_clear()
