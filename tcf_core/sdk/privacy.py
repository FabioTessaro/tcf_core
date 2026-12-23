"""Privacy for every app (guide 305, guide 202 `sdk.privacy`).

Declare the personal data of each doctype in the feature's `constants.py` (SEC-PRIV-001):

    from <core-app>.sdk.privacy import Inventory, PersonalField

    PERSONAL_DATA = {
        "Leave Request": Inventory(
            purpose="Employees request leave and their managers approve it",
            legal_basis="contract",
            fields={"employee_user": PersonalField(category="identification", subject="user")},
            erasure="anonymise",
            erasure_reason="Kept for payroll for ten years",
        ),
    }
    NO_PERSONAL_DATA = frozenset({"Leave Type"})

Every doctype of the app is in one of the two; the contract test `personal_data` fails
otherwise. Mark the schema fields that return personal data with `pii()` (SEC-PRIV-002):

    class MemberOut(BaseModel):
        email: str = pii()

`record_of_processing()` builds the platform's record of processing from the installed apps'
inventories; `locate`, `export` and `erase` serve data-subject requests (SEC-PRIV-004) for the
feature that offers them, which checks who may ask:

    found = privacy.locate(subject)                    # what is held, where
    files = privacy.attachments(found)                 # files whose content the DPO checks
    ref = privacy.export_file(subject, reason, fmt="pdf", doctype=..., name=...)
    outcomes = privacy.erase(subject, reason, files=["<File name>"])

Restriction of processing (GDPR Art. 18, ADR 0009): `restrict` keeps the person's records but
leaves them out of lists, the integration API and e-mails, read-only but for the Data
Protection Officer; `lift` needs the person told first, inside `notice()`:

    with privacy.notice():
        frappe.sendmail(recipients=[email], subject=..., message=...)
    privacy.lift("user", email, reason, notified_on=now_datetime())
"""

from __future__ import annotations

from collections.abc import Iterator, Mapping, Sequence
from contextlib import contextmanager
from datetime import datetime
from typing import Any

from tcf_core.privacy import inventory as _inventory
from tcf_core.privacy import ledger as _ledger
from tcf_core.privacy import render as _render
from tcf_core.privacy import restriction as _restriction
from tcf_core.privacy import service as _service
from tcf_core.privacy.declarations import (
    Category,
    Erasure,
    Inventory,
    LegalBasis,
    PersonalField,
    Subject,
    is_pii,
    pii,
)
from tcf_core.privacy.redaction import REDACTED, redact
from tcf_core.privacy.render import ExportFormat
from tcf_core.privacy.service import DataSubject, Erased, Located

__all__ = [
    "REDACTED",
    "Category",
    "DataSubject",
    "Erased",
    "Erasure",
    "ExportFormat",
    "Inventory",
    "LegalBasis",
    "Located",
    "PersonalField",
    "Subject",
    "attachments",
    "erase",
    "export",
    "export_file",
    "inventory",
    "is_pii",
    "is_restricted",
    "lift",
    "locate",
    "notice",
    "pii",
    "record_of_processing",
    "redact",
    "replay_erasures",
    "restrict",
    "restriction_of",
]


def inventory(app: str, doctype: str) -> Inventory | None:
    """The personal-data inventory of DOCTYPE in APP; None when it holds none."""
    return _inventory.inventory(app, doctype)


def record_of_processing(apps: list[str] | None = None) -> list[dict[str, Any]]:
    """The record of processing (GDPR Art. 30) of APPS, by default every installed app."""
    return _inventory.record_of_processing(apps if apps is not None else _service.apps())


def locate(subject: DataSubject) -> list[Located]:
    """Every record that holds SUBJECT's personal data (SEC-PRIV-004)."""
    return _service.locate(subject)


def export(subject: DataSubject, reason: str | None = None) -> dict[str, Any]:
    """SUBJECT's personal data for access and portability requests; audited."""
    return _service.export(subject, reason)


def attachments(found: list[Located]) -> list[dict[str, Any]]:
    """The files attached to the records FOUND: file, file_name, size, doctype, record."""
    return _service.attachments(found)


def export_file(
    subject: DataSubject,
    reason: str,
    *,
    fmt: ExportFormat,
    doctype: str,
    name: str,
    field: str | None = None,
) -> Any:
    """SUBJECT's export as a PDF (access) or JSON (portability) file of the record DOCTYPE
    NAME, under its file policy; a `sdk.files.FileRef`. Run it in a background job."""
    return _render.export_file(subject, reason, fmt=fmt, doctype=doctype, name=name, field=field)


def erase(
    subject: DataSubject,
    reason: str,
    files: Sequence[str] = (),
    exempt: Mapping[str, str] | None = None,
) -> list[Erased]:
    """Erase SUBJECT's personal data as each doctype declares, and FILES (File names the Data
    Protection Officer chose), but not the EXEMPT records (`"<doctype>/<name>"` → why); an
    erased account is renamed to a pseudonym. Idempotent; audited."""
    return _service.erase(subject, reason, files, exempt)


def restrict(
    subject: DataSubject,
    reason: str,
    *,
    reference_doctype: str | None = None,
    reference_name: str | None = None,
) -> str:
    """Restrict the processing of SUBJECT's data (GDPR Art. 18); the restriction's name."""
    return _restriction.restrict(
        subject.kind,
        subject.id,
        reason,
        reference_doctype=reference_doctype,
        reference_name=reference_name,
    )


def lift(subject: DataSubject, reason: str, *, notified_on: datetime | None) -> None:
    """Lift SUBJECT's restriction; NOTIFIED_ON: when they were told (Art. 18(3)), required."""
    _restriction.lift(subject.kind, subject.id, reason, notified_on=notified_on)


def restriction_of(subject: DataSubject) -> str | None:
    """SUBJECT's active restriction, if any."""
    return _restriction.restriction_of(subject.kind, subject.id)


def is_restricted(doctype: str, name: str) -> bool:
    """Whether the record is under an active restriction (to explain a read-only record)."""
    return _restriction.is_restricted(doctype, name)


@contextmanager
def notice() -> Iterator[None]:
    """E-mails queued inside reach a restricted person: the notice of Art. 18(3)."""
    with _restriction.notice():
        yield


def replay_erasures(keys: Sequence[str], reason: str) -> list[tuple[str, str]]:
    """Erase again, after a restore, the subjects whose ledger keys are KEYS."""
    return _ledger.replay(keys, reason)
