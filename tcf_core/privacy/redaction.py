"""Redaction of personal data in log lines (SEC-PRIV-003, SEC-OBS-005).

Log lines carry identifiers (the user's id, a record's name), never personal data. The log
helpers pass every field through `redact`:

- a pydantic model is logged with its `pii()` fields replaced (SEC-PRIV-002);
- a field, or a key of a mapping, with a name that holds personal data in Frappe and the
  platform (`email`, `full_name`, `phone`, ...) is replaced, at any depth.
"""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

from pydantic import BaseModel

from tcf_core.privacy.declarations import is_pii

REDACTED = "[redacted]"

# Names of fields that hold personal data, whatever logs them: Frappe's User, Contact and
# Address fields, and the platform's own.
PERSONAL_NAMES = frozenset(
    {
        "email",
        "email_id",
        "full_name",
        "first_name",
        "middle_name",
        "last_name",
        "party_name",
        "phone",
        "phone_no",
        "mobile_no",
        "address_line1",
        "address_line2",
        "birth_date",
        "date_of_birth",
        "ip",
        "ip_address",
        "user_agent",
    }
)


def redact(name: str, value: Any) -> Any:
    """VALUE, logged under NAME, without its personal data."""
    if name in PERSONAL_NAMES and value not in (None, ""):
        return REDACTED
    return _clean(value)


def _clean(value: Any) -> Any:
    if isinstance(value, BaseModel):
        return {
            field: REDACTED if is_pii(type(value), field) else redact(field, item)
            for field, item in value
        }
    if isinstance(value, Mapping):
        return {key: redact(str(key), item) for key, item in value.items()}
    if isinstance(value, list | tuple | set | frozenset):
        return [_clean(item) for item in value]
    return value
