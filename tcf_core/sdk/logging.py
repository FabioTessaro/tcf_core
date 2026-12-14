"""Trace ids and structured logging (SYS-LIFE-001, SEC-OBS-001, SEC-OBS-002).

The client sends one `X-Trace-Id` per user action; the request hooks take it, or create one
when it is missing or malformed. Code outside a request (jobs, the console) gets a fresh id.
"""

from __future__ import annotations

import logging
import re
import uuid
from typing import Any

import frappe

TRACE_HEADER = "X-Trace-Id"
_VALID = re.compile(r"^[A-Za-z0-9-]{8,64}$")


def new_trace_id() -> str:
    return uuid.uuid4().hex


def set_trace_id(value: str | None) -> str:
    """Use VALUE as this request's trace id when it is well formed, else a new one."""
    current = value if value and _VALID.match(value) else new_trace_id()
    frappe.local.trace_id = current
    return current


def trace_id() -> str:
    """The trace id of the current request or job."""
    current: str | None = getattr(frappe.local, "trace_id", None)
    return current or set_trace_id(None)


class _TraceAdapter(logging.LoggerAdapter[logging.Logger]):
    def process(self, msg: Any, kwargs: Any) -> tuple[Any, Any]:
        return f"{msg} trace_id={trace_id()}", kwargs


def get_logger(name: str) -> logging.LoggerAdapter[logging.Logger]:
    """A logger named `<app>.<feature>` whose records carry the trace id (SEC-OBS-002)."""
    return _TraceAdapter(frappe.logger(name, allow_site=True), {})
