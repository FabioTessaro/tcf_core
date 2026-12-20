"""Typed accessor of Core Settings (DOM-SET-001, DOM-SET-002)."""

from pydantic import BaseModel, ConfigDict

from tcf_core.auth.constants import SESSION_MINUTES_SYSTEM_USERS, SESSION_MINUTES_WEBSITE_USERS
from tcf_core.sdk.settings import SettingsAccessor


class CapabilityChoice(BaseModel):
    """The app chosen to provide a capability several apps provide (DOM-CAP-004)."""

    model_config = ConfigDict(frozen=True)
    capability: str
    app: str


class FilePolicyTightening(BaseModel):
    """One file policy of the code, tightened (BE-FILE-006): empty values keep the code's."""

    model_config = ConfigDict(frozen=True)
    policy: str
    max_size: int | None = None
    antivirus: str | None = None
    allowed_types: str | None = None


class CoreSettings(BaseModel):
    model_config = ConfigDict(frozen=True)

    # The portal's name for everyone (DOM-SET-004); empty: the portal's built-in name.
    portal_name: str = ""
    capability_providers: tuple[CapabilityChoice, ...] = ()
    file_policy_tightening: tuple[FilePolicyTightening, ...] = ()

    # Requests per minute of each rate tier (guide 307).
    rate_limit_default: int = 600
    rate_limit_write: int = 120
    rate_limit_expensive: int = 10
    rate_limit_guest: int = 30

    # Minutes without activity before a session ends (SEC-BASE-003).
    session_minutes_system_users: int = SESSION_MINUTES_SYSTEM_USERS
    session_minutes_website_users: int = SESSION_MINUTES_WEBSITE_USERS


settings = SettingsAccessor("Core Settings", CoreSettings)
