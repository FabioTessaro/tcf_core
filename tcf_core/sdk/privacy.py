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
feature that offers them, which checks who may ask.
"""

from __future__ import annotations

from typing import Any

from tcf_core.privacy import inventory as _inventory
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
from tcf_core.privacy.service import DataSubject, Erased, Located

__all__ = [
    "REDACTED",
    "Category",
    "DataSubject",
    "Erased",
    "Erasure",
    "Inventory",
    "LegalBasis",
    "Located",
    "PersonalField",
    "Subject",
    "erase",
    "export",
    "inventory",
    "is_pii",
    "locate",
    "pii",
    "record_of_processing",
    "redact",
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


def erase(subject: DataSubject, reason: str) -> list[Erased]:
    """Erase SUBJECT's personal data as each doctype declares; audited."""
    return _service.erase(subject, reason)
