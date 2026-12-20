"""The antivirus flow (guide 208 §4): upload → quarantine → scan → target class.

The scan runs as a background job after the upload commits, through the `virus_scanner`
capability (ClamAV in the reference deployment, `clamav.py`). Without a scanner the file
stays pending, and files whose policy requires a scan stay blocked (BE-FILE-008); a job
retries pending files.
"""

from __future__ import annotations

import frappe
from frappe.model.document import Document
from pydantic import BaseModel

from tcf_core.audit import service as audit
from tcf_core.files import service, store
from tcf_core.incidents import service as incidents
from tcf_core.sdk import jobs, realtime
from tcf_core.sdk.capabilities import VIRUS_SCANNER, ScanRequest, capability

# Realtime events of the files feature (CT-RT-002): `tcf_core:files:scan-finished`.
SCAN_EVENT = "scan-finished"


class ScanFinished(BaseModel):
    """A stored file's scan finished: the client reads the file again (CT-RT-004)."""

    file: str
    scan_status: str


def enqueue(name: str) -> None:
    jobs.enqueue("tcf_core.files.scan.run", job_id=f"tcf_core:files:scan:{name}", file=name)


def run(file: str) -> str:
    """The job: scan FILE once and commit; return its scan status afterwards."""
    status = scan_once(file)
    frappe.db.commit()  # nosemgrep: a background job commits its own work
    return status


def scan_once(file: str) -> str:
    """Scan FILE once, in the caller's transaction; return its scan status afterwards."""
    doc = service.load(file)
    if doc.scan_status != "pending" or doc.transfer_status not in ("", "stored"):
        return str(doc.scan_status)
    result = capability(VIRUS_SCANNER).scan(
        ScanRequest(
            bucket=store.bucket(doc.storage_class),
            key=doc.object_key,
            size=int(doc.file_size or 0),
        )
    )
    if result.status == "unavailable":
        return "pending"
    if result.status == "clean":
        service.release(file, "clean")
    elif result.status == "too_large" and not doc.scan_required:
        # An async policy releases what the scanner cannot read, flagged (guide 208).
        service.release(file, "too_large")
    else:
        detail = result.signature or result.status
        frappe.db.set_value(
            "File",
            file,
            {"scan_status": result.status, "scan_detail": detail[:140]},
            update_modified=False,
        )
        doc.reload()
        infected = result.status == "infected"
        audit.record(
            "infected" if infected else "not_scanned",
            category="security" if infected else "data",
            doc=doc,
            data={"signature": result.signature, "engine": result.engine},
        )
        if infected:
            # An antivirus detection opens a security incident candidate (SEC-INC-002).
            incidents.raise_candidate(
                "antivirus",
                f"antivirus:{file}",
                frappe._("Malware detected in an uploaded file"),
                evidence={
                    "file": file,
                    "signature": result.signature,
                    "engine": result.engine,
                    "attached_to": [doc.attached_to_doctype, doc.attached_to_name],
                },
            )
    doc.reload()
    notify(doc)
    return str(doc.scan_status)


def notify(doc: Document) -> None:
    """Tell the uploader and the record's open views that the scan finished (realtime)."""
    message = ScanFinished(file=str(doc.name), scan_status=str(doc.scan_status))
    realtime.publish("tcf_core", "files", SCAN_EVENT, message, user=doc.owner)
    if doc.attached_to_doctype and doc.attached_to_name:
        realtime.publish(
            "tcf_core",
            "files",
            SCAN_EVENT,
            message,
            doctype=doc.attached_to_doctype,
            docname=doc.attached_to_name,
        )
