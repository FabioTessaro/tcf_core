"""Audit trail helpers for every app (guide 302, guide 202 `sdk.audit`).

    audit("approved", doc, reason="…", level=2)

records a business action in the current transaction (SEC-AUD-003). Data changes and security
events are captured by core itself.

The read side is for auditors' reports and exports (SEC-AUD-011), the governance app's
screens: `events` reads a page of the trail with the sdk list query (filter by record, user,
period, category), `export_rows` and `export_csv` every matching event, `last_verification` the
outcome of the daily chain check (SEC-AUD-006). Reads follow the Audit Event permissions:
Auditor and System Manager.
"""

from __future__ import annotations

from collections.abc import Iterator
from typing import Any

from frappe.model.document import Document

from tcf_core.audit import queries, service
from tcf_core.audit.constants import Category
from tcf_core.audit.queries import EVENTS as EVENT_LIST
from tcf_core.audit.queries import AuditEventRow, ChainVerification
from tcf_core.sdk.pagination import ListPage, ListQuery

__all__ = [
    "EVENT_LIST",
    "AuditEventRow",
    "ChainVerification",
    "audit",
    "configuration_change",
    "events",
    "export_csv",
    "export_rows",
    "last_verification",
    "record_deploy",
]


def audit(
    event: str,
    doc: Document | None = None,
    *,
    reason: str | None = None,
    category: Category = "action",
    **data: Any,
) -> str:
    """Record EVENT about DOC (optional) with REASON and extra DATA; return the event name."""
    return service.record(event, category=category, doc=doc, reason=reason, data=data or None)


def configuration_change(doc: Document, reason: str | None = None) -> str:
    """Record a change of configuration DOC with its field-level diff (SEC-AUD-001)."""
    return service.record(
        "changed", category="configuration", doc=doc, reason=reason, changes=service.diff(doc)
    )


def record_deploy(version: str, actor: str) -> str:
    """Record a platform deploy or rollback; every deploy calls it (DEL-CD-003, step 8):

    bench --site all execute tcf_core.sdk.audit.record_deploy \\
        --kwargs "{'version': …, 'actor': …}"
    """
    return service.record(
        "deployed", category="configuration", data={"version": version, "actor": actor}
    )


def events(query: ListQuery) -> ListPage[AuditEventRow]:
    """One page of the Audit Events the current user may read (SEC-AUD-011). EVENT_LIST says
    which keys QUERY may sort and filter."""
    return queries.events(query)


def export_rows(query: ListQuery) -> Iterator[AuditEventRow]:
    """Every event QUERY matches, up to 100 000; the export is itself audited. A large export
    runs as a job (BE-ASYNC-003, `sdk.jobs`)."""
    return queries.export_rows(query)


def export_csv(query: ListQuery) -> str:
    """`export_rows` as CSV text."""
    return queries.export_csv(query)


def last_verification(stream: str = "main") -> ChainVerification | None:
    """The outcome of the last daily verification of STREAM's hash chain (SEC-AUD-006)."""
    return queries.last_verification(stream)
