"""The export of a data-subject request as a file (SEC-PRIV-004, SEC-REC-006): a readable PDF
for access requests (GDPR Art. 15) or JSON for portability (Art. 20), stored as a restricted
file of the request record that asked for it."""

from __future__ import annotations

import json
from typing import Any, Literal

import frappe
from frappe.utils import today

from tcf_core.privacy.service import DataSubject, export
from tcf_core.sdk.files import FileRef, store

ExportFormat = Literal["pdf", "json"]

TEMPLATE = "tcf_core/templates/privacy/export.html"


def render(data: dict[str, Any], fmt: ExportFormat) -> bytes:
    """DATA (from `export`) as FMT, in the current language."""
    if fmt == "json":
        return (json.dumps(data, indent=2, ensure_ascii=False, default=str) + "\n").encode()
    from frappe.utils.pdf import get_pdf

    html = frappe.render_template(TEMPLATE, {"data": data, "lang": frappe.local.lang})
    return bytes(get_pdf(html))


def export_file(
    subject: DataSubject,
    reason: str,
    *,
    fmt: ExportFormat,
    doctype: str,
    name: str,
    field: str | None = None,
) -> FileRef:
    """Export SUBJECT's data as FMT and store it as a file of the record DOCTYPE NAME (the
    request), under that doctype's file policy; audited as a read."""
    content = render(export(subject, reason), fmt)
    return store(
        content,
        doctype=doctype,
        name=name,
        field=field,
        file_name=f"personal-data-{today()}.{fmt}",
    )
