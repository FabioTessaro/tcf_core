"""Records management for every app (guide 304, guide 202 `sdk.records`).

    if records.on_hold(doc): ...                   # SEC-REC-004
    records.retention_class("core-default")         # label, period, trigger, disposition
    records.is_declared(doc)                        # a controlled record (SEC-REC-002)

Declare each business doctype's retention in the feature's `constants.py` (SEC-REC-001):

    RETENTION = {"Leave Request": Retention(retention_class="hr-leave", declared_at="submit")}

Core refuses deleting a declared record (SEC-REC-005).

Holds are enforced by core on every business doctype and every stored file; apps ask only to
explain the state to users (e.g. hide a delete action).
"""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict

from tcf_core.records import retention as _retention
from tcf_core.records import service
from tcf_core.records.constants import DEFAULT_RETENTION_CLASS
from tcf_core.records.declarations import DeclaredAt, Retention

__all__ = [
    "DEFAULT_RETENTION_CLASS",
    "DeclaredAt",
    "DeclaredRetention",
    "Retention",
    "RetentionClassInfo",
    "declarations",
    "is_declared",
    "on_hold",
    "retention_class",
]


class RetentionClassInfo(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    code: str
    label: str
    retention_period: int
    period_unit: str
    trigger: str
    disposition: str


class DeclaredRetention(BaseModel):
    """One doctype's retention declaration, as an app's code declares it."""

    model_config = ConfigDict(extra="forbid", frozen=True)
    app: str
    doctype: str
    retention_class: str
    declared_at: DeclaredAt
    states: list[str]


def declarations() -> list[DeclaredRetention]:
    """Every installed platform app's retention declarations (SEC-REC-001)."""
    from tcf_core.privacy.service import apps

    return [
        DeclaredRetention(
            app=app,
            doctype=doctype,
            retention_class=r.retention_class,
            declared_at=r.declared_at,
            states=sorted(r.states),
        )
        for app in apps()
        for doctype, r in _retention.declared(app)
    ]


def on_hold(doc: Any) -> bool:
    """Whether DOC (for a File: also its record) is under an active legal hold."""
    return service.on_hold(doc)


def retention_class(code: str) -> RetentionClassInfo | None:
    found = service.retention_class(code)
    return RetentionClassInfo(**found) if found else None


def is_declared(doc: Any) -> bool:
    """Whether DOC, as stored, is a controlled record its doctype's declaration names."""
    return _retention.is_declared(doc)
