"""Scheduled jobs of the audit trail (guide 302)."""

from __future__ import annotations

import json

import frappe

from tcf_core.audit import service
from tcf_core.audit.constants import ARCHIVE_BATCH, BROKEN, HASHED_FIELDS, VERIFIED
from tcf_core.files import service as files
from tcf_core.incidents import service as incidents
from tcf_core.sdk.logging import get_logger

_log = get_logger("tcf_core.audit")


def verify_chains() -> dict[str, int | None]:
    """Daily: recompute every audit stream's hash chain (SEC-AUD-006). The outcome is logged,
    `audit_chain_verified` or, at ERROR, `audit_chain_broken` with the first bad sequence
    number, and recorded as an audit event (`chain_verified`, `chain_broken`) that
    `sdk.audit.last_verification` reads; a broken chain opens a security incident candidate
    (SEC-INC-002). Showing them to people is the governance app's job (SYS-APP-003)."""
    results: dict[str, int | None] = {}
    # perm-bypass: the job checks every stream, whoever runs it.
    for stream in frappe.get_all("Audit Stream", pluck="name"):
        broken = service.verify(stream)
        results[stream] = broken
        if broken is None:
            _log.info("audit_chain_verified", stream=stream)
            service.record(VERIFIED, category="security", data={"stream": stream})
        else:
            _log.error("audit_chain_broken", stream=stream, seq=broken)
            service.record(BROKEN, category="security", data={"stream": stream, "seq": broken})
            incidents.raise_candidate(
                "audit_chain",
                f"audit_chain:{stream}",
                frappe._("Audit trail chain broken"),
                evidence={"stream": stream, "first_bad_seq": broken},
                severity="High",
            )
    return results


def archive_events() -> dict[str, int]:
    """Hourly: copy the events not archived yet to the `audit-archive` storage class (SEC-AUD-005),
    stream by stream, in order: one JSON-lines object per batch, at
    `<site>/<stream>/<first seq>-<last seq>.jsonl`, never replaced. Each stream's head
    remembers the last archived event, so a retried or overlapping run copies nothing twice
    (BE-ASYNC-004). Without an object store nothing is copied and `audit_archive_unavailable`
    is logged. The events archived per stream."""
    copied: dict[str, int] = {}
    # perm-bypass: the job archives every stream, whoever runs it.
    for head in frappe.get_all("Audit Stream", fields=["name", "archived_seq"]):
        archived = int(head.archived_seq or 0)
        copied[head.name] = 0
        while True:
            # perm-bypass: as above.
            rows = frappe.get_all(
                "Audit Event",
                filters={"stream": head.name, "seq": [">", archived]},
                fields=["name", "hash", *HASHED_FIELDS],
                order_by="seq asc",
                limit=ARCHIVE_BATCH,
            )
            if not rows:
                break
            first, last = int(rows[0].seq), int(rows[-1].seq)
            key = f"{frappe.local.site}/{head.name}/{first:012d}-{last:012d}.jsonl"
            body = "".join(json.dumps(row, default=str, sort_keys=True) + "\n" for row in rows)
            if not files.archive(key, body.encode()):
                _log.warning("audit_archive_unavailable", stream=head.name)
                return copied
            frappe.db.set_value(
                "Audit Stream", head.name, "archived_seq", last, update_modified=False
            )
            frappe.db.commit()  # nosemgrep: each archived batch is kept, whatever follows
            archived = last
            copied[head.name] += len(rows)
        if copied[head.name]:
            _log.info("audit_archived", stream=head.name, events=copied[head.name])
    return copied
