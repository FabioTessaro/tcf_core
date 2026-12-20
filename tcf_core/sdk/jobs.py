"""Background jobs for every app (guide 207 BE-ASYNC-001, guide 202 `sdk.jobs`).

    from tcf_core.sdk import jobs

    jobs.enqueue("hr.leave_requests.jobs.send_reminders", queue="long", request=doc.name)

The job runs as the user who enqueued it (Frappe does that), with the enqueuing request's
trace id, so its log lines and audit events join the user action that started it
(SYS-LIFE-001), and with its audit context: who was impersonating that user, if anyone.
Jobs are enqueued once the current transaction commits, so they never see uncommitted data
or run for a change that was rolled back. Jobs live in the slice's `jobs.py` (BE-ASYNC-002)
and are idempotent or guarded (BE-ASYNC-004): pass a `job_id` to keep one job of a kind
in the queue.
"""

from __future__ import annotations

from typing import Any, Literal

import frappe
from pydantic import BaseModel, ConfigDict

from tcf_core.sdk.logging import set_trace_id, trace_id

__all__ = ["JobContext", "context", "enqueue", "run"]

Queue = Literal["short", "default", "long"]
_RUNNER = "tcf_core.sdk.jobs.run"


class JobContext(BaseModel):
    """What a job carries from the request that enqueued it (BE-ASYNC-001)."""

    model_config = ConfigDict(extra="forbid", frozen=True)
    trace_id: str
    user: str
    impersonated_by: str | None = None


def context() -> JobContext:
    """The context of the current request or job, as `enqueue` passes it on."""
    current: JobContext | None = getattr(frappe.local, "job_context", None)
    data = getattr(frappe.session, "data", None) or {}
    return JobContext(
        trace_id=trace_id(),
        user=frappe.session.user,
        impersonated_by=data.get("impersonated_by")
        or (current.impersonated_by if current else None),
    )


def enqueue(
    method: str,
    *,
    queue: Queue = "default",
    job_id: str | None = None,
    timeout: int | None = None,
    after_commit: bool = True,
    **kwargs: Any,
) -> None:
    """Run METHOD (a dotted path) with KWARGS in a background worker on QUEUE.

    JOB_ID (namespaced `<app>:<feature>:…`, like cache keys): a job with this id already
    queued or running is not queued again. AFTER_COMMIT (default): queued once the current
    transaction commits, never when it rolls back."""
    frappe.enqueue(
        _RUNNER,
        queue=queue,
        timeout=timeout,
        enqueue_after_commit=after_commit,
        job_id=job_id,
        deduplicate=job_id is not None,
        job_method=method,
        job_context=context().model_dump(),
        job_kwargs=kwargs,
    )


def run(job_method: str, job_context: dict[str, Any], job_kwargs: dict[str, Any]) -> Any:
    """The worker's side: restore the trace id and audit context, then call the job."""
    saved = getattr(frappe.local, "job_context", None)
    ctx = JobContext.model_validate(job_context)
    set_trace_id(ctx.trace_id)
    frappe.local.job_context = ctx
    try:
        return frappe.get_attr(job_method)(**job_kwargs)
    finally:
        frappe.local.job_context = saved
