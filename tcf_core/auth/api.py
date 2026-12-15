"""Portal API of the auth feature: core's auth endpoints (BE-API-022, guide 102 `auth/`)."""

import frappe

from tcf_core.auth import service
from tcf_core.auth.schemas import LoginIn, PasswordResetIn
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
