"""Permission-aware reads of the audit trail (BE-LAY-001, SEC-AUD-011).

Auditors and System Managers read Audit Events (their doctype permissions); the governance
app's screens filter them by record, user, period and category and export them."""

from __future__ import annotations

import csv
import io
import json
from collections.abc import Iterator
from datetime import datetime
from typing import Any

import frappe
from frappe.utils import get_datetime
from pydantic import BaseModel, ConfigDict

from tcf_core.audit import service
from tcf_core.audit.constants import BROKEN, MAIN_STREAM, VERIFIED, Category, Channel
from tcf_core.privacy.declarations import pii
from tcf_core.sdk.pagination import (
    ALL_OPERATORS,
    DATE_OPERATORS,
    TEXT_OPERATORS,
    ListPage,
    ListQuery,
    ListSort,
    ListSpec,
)

# Read models for other apps (`sdk.audit`), not portal API types: no `schemas.py`.


class AuditEventRow(BaseModel):
    """One Audit Event as auditors read it (SEC-AUD-011)."""

    model_config = ConfigDict(frozen=True)
    name: str
    timestamp: datetime
    event: str
    category: Category
    user: str  # the acting account's id
    impersonated_by: str | None = None
    channel: Channel
    ref_doctype: str | None = None
    ref_name: str | None = None
    reason: str | None = pii(None)
    changes: Any = pii(None)  # {field: [before, after]}
    data: Any = pii(None)
    ip: str | None = pii(None)
    trace_id: str | None = None
    stream: str
    seq: int


class ChainVerification(BaseModel):
    """The last daily verification of an audit stream's hash chain (SEC-AUD-006)."""

    model_config = ConfigDict(frozen=True)
    stream: str
    verified_at: datetime
    intact: bool
    first_bad_seq: int | None = None  # the first event that does not match, when broken


AUDIT_EVENT = "Audit Event"
# An export reads this many events at a time, and at most EXPORT_LIMIT in all: more is a job
# for the caller (BE-ASYNC-003).
EXPORT_PAGE = 500
EXPORT_LIMIT = 100_000

_FIELDS = {key: key for key in AuditEventRow.model_fields}
EVENTS = ListSpec(
    doctype=AUDIT_EVENT,
    fields=_FIELDS,
    sortable={"timestamp", "seq", "event", "category", "user"},
    filterable={
        "timestamp": DATE_OPERATORS,
        "event": TEXT_OPERATORS,
        "category": {"equals", "notEquals"},
        "user": TEXT_OPERATORS,
        "impersonated_by": TEXT_OPERATORS,
        "channel": {"equals", "notEquals"},
        "ref_doctype": {"equals", "notEquals", "empty", "notEmpty"},
        "ref_name": TEXT_OPERATORS,
        "trace_id": {"equals"},
        "stream": {"equals"},
        "seq": ALL_OPERATORS,
    },
    default_sort=[ListSort(field="seq", order="desc")],
)


def events(query: ListQuery) -> ListPage[AuditEventRow]:
    """One page of the Audit Events the current user may read, as QUERY filters them."""
    page = EVENTS.read(query)
    return ListPage[AuditEventRow](
        items=[_row(item) for item in page.items], total=page.total, page=page.page
    )


def export_rows(query: ListQuery) -> Iterator[AuditEventRow]:
    """Every event QUERY matches (its page and rows ignored), at most EXPORT_LIMIT, read page
    by page. The export itself is recorded as a read of the trail (SEC-AUD-001)."""
    service.record(
        "audit_exported",
        category="read",
        data={"filters": query.model_dump(mode="json")["filters"]},
    )
    # A read request (GET) is not committed by Frappe: the export's own event must be.
    frappe.local.flags.commit = True
    sort = query.sort or list(EVENTS.default_sort)
    done = 0
    page = 1
    while done < EXPORT_LIMIT:
        batch = EVENTS.read(
            query.model_copy(update={"page": page, "rows": EXPORT_PAGE, "sort": sort})
        )
        for item in batch.items[: EXPORT_LIMIT - done]:
            yield _row(item)
        done += len(batch.items)
        if done >= batch.total or not batch.items:
            return
        page += 1


def export_csv(query: ListQuery) -> str:
    """`export_rows` as CSV, one event per line; JSON columns as JSON text."""
    out = io.StringIO()
    writer = csv.writer(out)
    columns = list(AuditEventRow.model_fields)
    writer.writerow(columns)
    for row in export_rows(query):
        values = row.model_dump(mode="json")
        writer.writerow([_cell(values[c]) for c in columns])
    return out.getvalue()


def _cell(value: Any) -> str:
    """VALUE as a CSV cell; text a spreadsheet would run as a formula starts with a quote."""
    if value is None:
        return ""
    text = json.dumps(value, ensure_ascii=False) if isinstance(value, dict | list) else str(value)
    return f"'{text}" if text[:1] in ("=", "+", "-", "@", "\t", "\r") else text


def last_verification(stream: str = MAIN_STREAM) -> ChainVerification | None:
    """The last daily verification of STREAM's chain (SEC-AUD-006), None before the first."""
    rows = frappe.get_list(
        AUDIT_EVENT,
        filters={"event": ["in", [VERIFIED, BROKEN]], "category": "security"},
        fields=["timestamp", "event", "data"],
        order_by="seq desc",
        limit=50,
    )
    for row in rows:
        data = json.loads(row.data or "{}")
        if data.get("stream") != stream:
            continue
        return ChainVerification(
            stream=stream,
            verified_at=get_datetime(row.timestamp),
            intact=row.event == VERIFIED,
            first_bad_seq=data.get("seq"),
        )
    return None


def _row(item: dict[str, Any]) -> AuditEventRow:
    for key in ("changes", "data"):
        if isinstance(item.get(key), str):
            item[key] = json.loads(item[key])
    return AuditEventRow(**item)
