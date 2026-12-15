"""Error codes of the auth feature (guide 30)."""

from frappe.utils.translations import N_
from pydantic import BaseModel, ConfigDict

from tcf_core.sdk.errors import ErrorCatalog, ErrorCode


class LockMinutes(BaseModel):
    model_config = ConfigDict(extra="forbid")
    minutes: int


class AuthErrors(ErrorCatalog):
    namespace = "core.auth"
    generic = N_("Signing in did not work. Try again.")

    # One answer for a wrong email, a wrong password and a disabled account: it never says
    # which accounts exist.
    INVALID_CREDENTIALS = ErrorCode(401, N_("Email or password is incorrect."))
    ACCOUNT_LOCKED = ErrorCode(
        423, N_("Too many failed attempts. Try again in {minutes} minutes."), LockMinutes
    )
    PASSWORD_EXPIRED = ErrorCode(
        403, N_("Your password has expired. We sent you an email to choose a new one.")
    )
