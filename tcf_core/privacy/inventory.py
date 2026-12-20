"""The personal-data inventories of an app's doctypes and the record of processing
(SEC-PRIV-001).

The inventories are read from code: each doctype's JSON file in `<app>/<module>/doctype/` and
the `PERSONAL_DATA` and `NO_PERSONAL_DATA` of `<app>/<module>/constants.py`. No site is needed,
so the generator and the checks run anywhere.
"""

from __future__ import annotations

import importlib
import json
from dataclasses import dataclass
from functools import cache
from pathlib import Path
from typing import Any

from tcf_core.privacy.declarations import Inventory

# Field types whose value a person can be: free text, links, dates. Layout fields hold nothing.
LAYOUT_TYPES = frozenset(
    {"Section Break", "Column Break", "Tab Break", "HTML", "Button", "Heading", "Fold"}
)
# Field types erasure can empty or replace.
TEXT_TYPES = frozenset(
    {"Data", "Small Text", "Text", "Long Text", "Text Editor", "Markdown Editor", "Code", "JSON"}
)
LINK_TYPES = frozenset({"Link", "Dynamic Link"})


@dataclass(frozen=True)
class FieldInfo:
    fieldtype: str
    options: str
    reqd: bool


@dataclass(frozen=True)
class DoctypeInfo:
    """One doctype of an app, as its JSON file declares it."""

    app: str
    module: str  # the module's folder, e.g. "party"
    name: str
    istable: bool
    issingle: bool
    fields: dict[str, FieldInfo]


@dataclass(frozen=True)
class Declared:
    doctype: DoctypeInfo
    inventory: Inventory | None  # None: declared in NO_PERSONAL_DATA


def app_root(app: str) -> Path:
    return Path(importlib.import_module(app).__file__ or "").parent


@cache
def doctypes(app: str) -> tuple[DoctypeInfo, ...]:
    """Every doctype APP's code defines, in a stable order."""
    found = []
    for path in sorted(app_root(app).glob("*/doctype/*/*.json")):
        if path.stem != path.parent.name:
            continue
        data = json.loads(path.read_text())
        if data.get("doctype") != "DocType":
            continue
        found.append(
            DoctypeInfo(
                app=app,
                module=path.parent.parent.parent.name,
                name=str(data["name"]),
                istable=bool(data.get("istable")),
                issingle=bool(data.get("issingle")),
                fields={
                    str(f["fieldname"]): FieldInfo(
                        fieldtype=str(f["fieldtype"]),
                        options=str(f.get("options") or ""),
                        reqd=bool(f.get("reqd")),
                    )
                    for f in data.get("fields", [])
                    if f.get("fieldtype") not in LAYOUT_TYPES
                },
            )
        )
    return tuple(found)


def constants(app: str, module: str) -> tuple[dict[str, Inventory], frozenset[str]]:
    """The `PERSONAL_DATA` and `NO_PERSONAL_DATA` of MODULE's `constants.py` in APP."""
    name = f"{app}.{module}.constants"
    try:
        found = importlib.import_module(name)
    except ModuleNotFoundError as exc:
        if exc.name not in (name, name.rsplit(".", 1)[0]):
            raise  # a broken import inside constants.py
        return {}, frozenset()
    return dict(getattr(found, "PERSONAL_DATA", {})), frozenset(
        getattr(found, "NO_PERSONAL_DATA", ())
    )


def declared(app: str) -> list[Declared]:
    """APP's doctypes with their declarations; a doctype declared nowhere is left out (see
    `problems`). Then the framework doctypes APP declares (`framework_declared`)."""
    result = []
    for info in doctypes(app):
        inventories, none = constants(app, info.module)
        if info.name in inventories:
            result.append(Declared(info, inventories[info.name]))
        elif info.name in none:
            result.append(Declared(info, None))
    return result + framework_declared(app)


def framework_declared(app: str) -> list[Declared]:
    """Frappe's doctypes whose personal data APP declares, in `FRAMEWORK_PERSONAL_DATA` of a
    module's `constants.py`: Frappe declares none, and the platform processes them (the
    account's own data, SEC-PRIV-004). Each is read from Frappe's JSON file; the entry is
    APP's."""
    result = []
    for module in sorted({info.module for info in doctypes(app)} | _modules(app)):
        for name, inv in sorted(_framework_constants(app, module).items()):
            result.append(Declared(_framework_doctype(app, module, name), inv))
    return result


def _modules(app: str) -> set[str]:
    return {path.parent.name for path in app_root(app).glob("*/constants.py")}


def _framework_constants(app: str, module: str) -> dict[str, Inventory]:
    try:
        found = importlib.import_module(f"{app}.{module}.constants")
    except ModuleNotFoundError:
        return {}
    return dict(getattr(found, "FRAMEWORK_PERSONAL_DATA", {}))


@cache
def _framework_doctype(app: str, module: str, name: str) -> DoctypeInfo:
    folder = name.lower().replace(" ", "_")
    path = next(app_root("frappe").glob(f"*/doctype/{folder}/{folder}.json"))
    data = json.loads(path.read_text())
    return DoctypeInfo(
        app=app,
        module=module,
        name=name,
        istable=bool(data.get("istable")),
        issingle=bool(data.get("issingle")),
        fields={
            str(f["fieldname"]): FieldInfo(
                fieldtype=str(f["fieldtype"]),
                options=str(f.get("options") or ""),
                reqd=bool(f.get("reqd")),
            )
            for f in data.get("fields", [])
            if f.get("fieldtype") not in LAYOUT_TYPES
        },
    )


def inventory(app: str, doctype: str) -> Inventory | None:
    for entry in declared(app):
        if entry.doctype.name == doctype:
            return entry.inventory
    return None


def problems(app: str) -> list[str]:
    """What is wrong with APP's declarations: doctypes declared nowhere, or twice; declared
    fields the doctype lacks; subjects on fields that do not link to them; mandatory links an
    anonymisation cannot empty; names declared for doctypes the app does not define."""
    found: list[str] = []
    by_module: dict[str, list[DoctypeInfo]] = {}
    for info in doctypes(app):
        by_module.setdefault(info.module, []).append(info)
    for module, infos in sorted(by_module.items()):
        inventories, none = constants(app, module)
        names = {info.name for info in infos}
        for extra in sorted((set(inventories) | none) - names):
            found.append(f"{app}.{module}.constants declares {extra!r}, not a doctype of {module}")
        for info in infos:
            where = f"{app}.{module}.constants"
            if info.name in inventories and info.name in none:
                found.append(f"{info.name}: in both PERSONAL_DATA and NO_PERSONAL_DATA of {where}")
                continue
            if info.name not in inventories and info.name not in none:
                found.append(f"{info.name}: no personal-data declaration in {where} (SEC-PRIV-001)")
                continue
            if info.name in inventories:
                found += _field_problems(info, inventories[info.name])
    for entry in framework_declared(app):
        if entry.inventory is None:
            continue
        found += _field_problems(entry.doctype, entry.inventory)
    return found


def _field_problems(info: DoctypeInfo, inv: Inventory) -> list[str]:
    found = []
    targets = {"user": "User", "party": "Party"}
    for name, field in inv.fields.items():
        df = info.fields.get(name)
        if df is None:
            found.append(f"{info.name}.{name}: declared personal, not a field of the doctype")
            continue
        if field.subject and not (df.fieldtype == "Link" and df.options == targets[field.subject]):
            found.append(
                f"{info.name}.{name}: subject {field.subject!r} on a field that is no Link "
                f"to {targets[field.subject]}"
            )
        if (
            (info.istable or inv.erasure == "anonymise")
            and df.reqd
            and df.fieldtype not in TEXT_TYPES
        ):
            found.append(
                f"{info.name}.{name}: a mandatory {df.fieldtype} cannot be anonymised; "
                "declare the doctype's erasure 'retain' or make the field optional"
            )
    if inv.subject == "party" and info.name != "Party":
        found.append(f"{info.name}: only Party records are themselves about a party")
    if inv.subject == "user" and info.name != "User":
        found.append(f"{info.name}: only User records are themselves about a user")
    return found


def record_of_processing(apps: list[str]) -> list[dict[str, Any]]:
    """The record of processing (GDPR Art. 30) of APPS: one entry per doctype with personal
    data, in a stable order."""
    entries = []
    for app in apps:
        for entry in declared(app):
            inv = entry.inventory
            if inv is None:
                continue
            entries.append(
                {
                    "app": app,
                    "doctype": entry.doctype.name,
                    "purpose": inv.purpose,
                    "legal_basis": inv.legal_basis,
                    "categories": inv.categories,
                    "special_categories": inv.special,
                    "fields": {
                        name: field.model_dump(exclude_defaults=True)
                        for name, field in sorted(inv.fields.items())
                    },
                    "erasure": "with its parent" if entry.doctype.istable else inv.erasure,
                    "erasure_reason": inv.erasure_reason or None,
                }
            )
    return entries
