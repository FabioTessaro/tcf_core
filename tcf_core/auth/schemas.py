"""Request and response models of the auth endpoints (BE-LAY-005)."""

from pydantic import BaseModel, ConfigDict, Field

# Frappe refuses longer passwords (frappe.auth.MAX_PASSWORD_SIZE).
MAX_PASSWORD_LENGTH = 512


class LoginIn(BaseModel):
    """Sign in with email and password."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    email: str = Field(min_length=1, max_length=140)
    password: str = Field(min_length=1, max_length=MAX_PASSWORD_LENGTH)


class PasswordResetIn(BaseModel):
    """Ask for a password reset link."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    email: str = Field(min_length=3, max_length=140, pattern=r"^[^@\s]+@[^@\s]+$")
