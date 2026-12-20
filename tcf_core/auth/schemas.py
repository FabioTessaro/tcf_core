"""Request and response models of the auth endpoints (BE-LAY-005)."""

from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from tcf_core.sdk.privacy import pii

# Frappe refuses longer passwords (frappe.auth.MAX_PASSWORD_SIZE).
MAX_PASSWORD_LENGTH = 512
# Frappe's reset keys are hex hashes (frappe.generate_hash: 56 characters).
ResetKey = Annotated[str, Field(min_length=1, max_length=128, pattern=r"^[0-9a-f]+$")]


class LoginIn(BaseModel):
    """Sign in with email and password."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    email: str = pii(min_length=1, max_length=140)
    password: str = Field(min_length=1, max_length=MAX_PASSWORD_LENGTH)


class PasswordResetIn(BaseModel):
    """Ask for a password reset link."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    email: str = pii(min_length=3, max_length=140, pattern=r"^[^@\s]+@[^@\s]+$")


class ResetKeyIn(BaseModel):
    """A reset key, from the link in the email."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    key: ResetKey


class ResetKeyOut(BaseModel):
    """The account a valid reset key belongs to, for the browser's password manager."""

    email: str = pii()


class SetPasswordIn(BaseModel):
    """Choose a new password with a reset key."""

    model_config = ConfigDict(extra="forbid")

    key: ResetKey
    password: str = Field(min_length=1, max_length=MAX_PASSWORD_LENGTH)
