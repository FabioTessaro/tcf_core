"""Request and response models of the account feature (BE-LAY-005)."""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from tcf_core.privacy.declarations import pii


class LanguageIn(BaseModel):
    """Choose the language of your account."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    code: str = Field(min_length=2, max_length=10, pattern=r"^[a-z]{2,3}(-[A-Za-z]{2,4})?$")


class PreferencesIn(BaseModel):
    """Preferences to store on your account; a null value removes one (FE-SDK-004)."""

    model_config = ConfigDict(extra="forbid")

    values: dict[str, Any] = Field(max_length=50)


class AccountBoot(BaseModel):
    """Core's part of the boot data: the signed-in user's preferences (CT-BOOT-001), and the
    site, whose socket.io namespace the portal's realtime client joins (CT-RT-005)."""

    preferences: dict[str, Any]
    site: str


class AccessReviewRow(BaseModel):
    """One account in the access review report (SEC-BASE-010)."""

    model_config = ConfigDict(frozen=True)
    user: str  # the account's id
    full_name: str | None = pii(None)
    user_type: str
    enabled: bool
    roles: list[str]  # granted roles, sorted
    parties: list[str]  # parties the account is a valid member of today, sorted
    service_account: bool  # an integration client's service account (guide 204)
    last_login: datetime | None = None
    last_active: datetime | None = None
