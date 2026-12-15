"""Login, logout and the password-reset request (BE-API-022).

Frappe does the work: credential checks, lockout, the session and the reset token. This
service maps Frappe's outcomes to the auth error codes and records what Frappe's own log
does not (a locked attempt, a reset request) as security events (SEC-AUD-001).
"""

from __future__ import annotations

import frappe
from frappe.auth import LoginManager
from frappe.utils import cint

from tcf_core.audit import service as audit
from tcf_core.auth.errors import AuthErrors
from tcf_core.sdk.errors import AppError


def login(login_manager: LoginManager, email: str, password: str) -> None:
    """Sign in with EMAIL and PASSWORD: the session cookie is set on the response."""
    try:
        if frappe.get_system_settings("disable_user_pass_login"):
            raise AuthErrors.INVALID_CREDENTIALS()
        # Frappe's LoginManager.login, without its reading of the request's form.
        login_manager.run_trigger("before_login")
        login_manager.authenticate(user=email, pwd=password)
        frappe.clear_cache(user=login_manager.user)
        if login_manager.force_user_to_reset_password():
            frappe.get_doc("User", login_manager.user)._reset_password(
                send_email=True, password_expired=True
            )
            _record_and_commit("password_expired", login_manager.user)
            raise AuthErrors.PASSWORD_EXPIRED()
        login_manager.post_login()
    except AppError:
        raise
    except frappe.SecurityException:
        # Locked out (per account or per address): Frappe logs nothing for it.
        _record_and_commit("login_locked", "Guest", {"username": email})
        minutes = max(1, cint(frappe.get_system_settings("allow_login_after_fail")) // 60)
        raise AuthErrors.ACCOUNT_LOCKED(minutes=minutes) from None
    except frappe.AuthenticationError:
        # Wrong email or password, disabled account, address or hours not allowed. Frappe
        # has already logged the failure (audited as login_failed).
        raise AuthErrors.INVALID_CREDENTIALS() from None


def logout(login_manager: LoginManager) -> None:
    """End the current session (audited from Frappe's log as logout)."""
    login_manager.logout()


def request_password_reset(email: str) -> None:
    """Email a reset link to EMAIL's account, if there is one that may reset its password.

    The caller learns nothing either way (BE-API-022): unknown, disabled and administrator
    accounts are skipped silently, and mail failures are logged, not reported.
    """
    user = frappe.db.get_value("User", {"name": email}, ["name", "enabled"], as_dict=True)
    sent = bool(user and user.enabled and user.name not in frappe.STANDARD_USERS)
    if sent:
        try:
            frappe.get_doc("User", user.name)._reset_password(send_email=True)
        except Exception:
            frappe.log_error(title="Password reset email could not be sent")
    audit.record(
        "password_reset_requested",
        category="security",
        user="Guest",
        data={"username": email, "sent": sent},
    )
    # Frappe queues no message of its own here, but other hooks might: the answer is ours.
    frappe.clear_messages()


def _record_and_commit(event: str, user: str, data: dict[str, str] | None = None) -> None:
    """Record a security event that must outlive the failed request: the API layer rolls
    back on every error, so commit it first, as Frappe does for its failed-login log."""
    audit.record(event, category="security", user=user, data=data)
    frappe.db.commit()  # nosemgrep: the security event must survive the rollback
