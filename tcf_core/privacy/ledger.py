"""The erasure ledger (SEC-PRIV-004, ADR 0009): erasures replayed after a backup is restored.

A backup taken before an erasure brings the person's data back when it is restored. Every
erasure's audit event carries the subject's key: a keyed hash (HMAC-SHA256 with the site's
encryption key) of who was erased, which identifies nobody on its own. The audit trail is
copied to the audit archive every hour (SEC-AUD-005), outside the database the backup
restores. After a restore, `bench --site <site> core-privacy replay-erasures --archive <dir>`
reads the archived events, finds the restored users and parties whose key matches, and erases
them again.
"""

from __future__ import annotations

import hashlib
import hmac
import json
from collections.abc import Iterable
from pathlib import Path
from typing import Any

import frappe
from frappe.utils import get_datetime
from frappe.utils.password import get_encryption_key

ERASED_EVENT = "personal_data_erased"


def key(kind: str, subject_id: str) -> str:
    """The ledger key of the subject: stable for the site, meaningless without its key."""
    message = f"{kind}:{subject_id.strip().lower()}".encode()
    return hmac.new(get_encryption_key().encode(), message, hashlib.sha256).hexdigest()


def keys_from_archive(folder: Path, since: str | None = None) -> set[str]:
    """The subject keys of the erasures in the audit archive files under FOLDER (JSON lines,
    as `audit.jobs.archive_events` writes them), from SINCE (a date or datetime) on."""
    start = get_datetime(since) if since else None
    found: set[str] = set()
    for path in sorted(folder.rglob("*.jsonl")):
        for line in path.read_text().splitlines():
            if not line.strip():
                continue
            event: dict[str, Any] = json.loads(line)
            if event.get("event") != ERASED_EVENT:
                continue
            if start and get_datetime(event.get("timestamp")) < start:
                continue
            data = event.get("data") or {}
            if isinstance(data, str):
                data = json.loads(data)
            if data.get("subject_key"):
                found.add(str(data["subject_key"]))
    return found


def replay(keys: Iterable[str], reason: str) -> list[tuple[str, str]]:
    """Erase again the users and parties whose key is in KEYS; the (kind, id) erased."""
    from tcf_core.privacy.service import DataSubject, erase

    wanted = set(keys)
    if not wanted:
        return []
    found: list[tuple[str, str]] = []
    # perm-bypass: the replay runs from the command line, as the system.
    for name in frappe.get_all("User", pluck="name"):
        if key("user", name) in wanted:
            found.append(("user", name))
    # perm-bypass: as above.
    for name in frappe.get_all("Party", filters={"kind": "Person"}, pluck="name"):
        if key("party", name) in wanted:
            found.append(("party", name))
    for kind, subject_id in found:
        erase(DataSubject(kind=kind, id=subject_id), reason)  # type: ignore[arg-type]
    return found
