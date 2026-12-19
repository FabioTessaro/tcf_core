"""Portal API of the auth feature: core's auth endpoints (BE-API-022, guide 102 `auth/`)."""

import frappe

from tcf_core.auth import service
from tcf_core.auth.schemas import (
    LoginIn,
    PasswordResetIn,
    ResetKeyIn,
    ResetKeyOut,
    SetPasswordIn,
)
from tcf_core.sdk.api import guest_api, portal_api


@guest_api(write=True)
def login(data: LoginIn) -> None:
    """Sign in; the session cookie comes with the response."""
    service.login(frappe.local.login_manager, data.email, data.password)


@portal_api(write=True)
def logout() -> None:
    """Sign out of the current session."""
    service.logout(frappe.local.login_manager)


@guest_api(write=True)
def request_password_reset(data: PasswordResetIn) -> None:
    """Email a reset link if the account exists; the answer is the same either way."""
    service.request_password_reset(data.email)


@guest_api(write=True)
def check_reset_key(data: ResetKeyIn) -> ResetKeyOut:
    """The account a reset link is for, or `core.auth.reset_link_invalid`. POST only, so
    the key never sits in a URL that servers log."""
    return ResetKeyOut(email=service.check_reset_key(data.key))


@guest_api(write=True)
def set_password(data: SetPasswordIn) -> None:
    """Choose a new password with a reset key, then sign in; the session cookie comes with
    the response."""
    service.set_password(frappe.local.login_manager, data.key, data.password)
