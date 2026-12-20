"""Detector of repeated authentication failures (SEC-INC-002), on Frappe's authentication log.

Frappe commits the log of a failed login before it refuses the request, so the candidate is
committed with it."""

from __future__ import annotations

from frappe.model.document import Document

from tcf_core.incidents import service


def on_activity_log(doc: Document, method: str | None = None) -> None:
    if doc.operation == "Login" and doc.status == "Failed" and doc.user:
        service.check_authentication_failures(str(doc.user))
