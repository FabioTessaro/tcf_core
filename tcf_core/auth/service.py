"""Login, logout, the password-reset request and setting a new password (BE-API-022).

Frappe does the work: credential checks, lockout, the session, reset keys, their expiry and
the password policy. This service maps Frappe's outcomes to the auth error codes and records
what Frappe's own log does not (a locked attempt, a reset request, a reset key used or
refused) as security events (SEC-AUD-001).

Reset emails lead to the portal's set-password page (FE-SHELL-010). Welcome emails and
Desk's "Reset password" still lead to Frappe's `/update-password` (ADR 0006).

Session lifetimes (SEC-BASE-003): Frappe keeps one inactivity lifetime for every session
(System Settings' `session_expiry`); the platform's depend on the kind of user and live in Core
Settings. A new session gets its user's lifetime (`events.on_session_creation`), Frappe's cache
ends it after that; every request checks it again (`enforce_lifetime`), as Frappe reloads a
session missing from the cache checking only the site-wide lifetime, which is kept at the
longest of the two (`sync_site_lifetime`).
"""

from __future__ import annotations

from typing import Any
from urllib.parse import parse_qs, urlencode, urlparse

import frappe
from frappe.auth import LoginManager
from frappe.core.doctype.user.user import (
    User,
    _get_user_for_update_password,
    reset_user_data,
    test_password_strength,
)
from frappe.sessions import delete_session
from frappe.utils import cint, get_url, now_datetime, time_diff_in_seconds, today
from frappe.utils.password import update_password

from tcf_core.audit import service as audit
from tcf_core.auth.constants import MIN_SESSION_MINUTES
from tcf_core.auth.errors import AuthErrors
from tcf_core.interface.settings import settings
from tcf_core.sdk.errors import AppError, FieldError
from tcf_core.sdk.logging import get_logger

SET_PASSWORD_PATH = "/portal/set-password"  # noqa: S105  # a page address, not a secret

# The fields Frappe's password policy compares a new password with (zxcvbn user inputs).
_POLICY_INPUTS = ["first_name", "middle_name", "last_name", "email", "birth_date"]

# Reset links on development sites without a mail server, and nothing else (SEC-OBS-005).
dev_links = get_logger("tcf_core.auth.dev_links")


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
            send_reset_link(frappe.get_doc("User", login_manager.user), expired=True)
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
            send_reset_link(frappe.get_doc("User", user.name))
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


def send_reset_link(user: User, *, expired: bool = False) -> None:
    """Email USER a link to the portal's set-password page (FE-SHELL-010).

    Frappe makes and stores the key and sends its own email template; only the link's
    address is the portal's. EXPIRED: the password expired, the page says so.
    """
    frappe_link = user._reset_password(send_email=False)
    key = parse_qs(urlparse(frappe_link).query)["key"][0]
    query = {"key": key, **({"expired": "1"} if expired else {})}
    link = get_url(f"{SET_PASSWORD_PATH}?{urlencode(query)}", allow_header_override=False)
    if _log_link_without_mail(user.name, link):
        return
    user.password_reset_mail(link)


def _log_link_without_mail(user: str, link: str) -> bool:
    """Until a mail server exists, a developer reads the link in
    `logs/tcf_core.auth.dev_links.log`; True when it went there instead of an email.

    Only in developer mode and only without an outgoing email account: a reset link is a
    credential, so it goes to this development log only, never to the operational logs
    (SEC-OBS-005). A warning, because Frappe's loggers drop info records (WARNING under the
    dev server, ERROR otherwise).
    """
    if not frappe.conf.get("developer_mode") or frappe.db.exists(
        "Email Account", {"enable_outgoing": 1}
    ):
        return False
    dev_links.warning("password_reset_link", account=user, link=link)
    return True


def check_reset_key(key: str) -> str:
    """The email of the account KEY resets, or `reset_link_invalid`."""
    return _account_for_key(key)


def set_password(login_manager: LoginManager, key: str, password: str) -> None:
    """Set the password of KEY's account to PASSWORD and sign in as that account.

    Frappe checks the key and its expiry and applies the password policy, compared with the
    account's own name and email; the key is spent, and the account's other sessions end
    when the site's `logout_on_password_reset` says so.
    """
    user = _account_for_key(key)
    _check_policy(user, password)
    update_password(
        user,
        password,
        logout_all_sessions=bool(cint(frappe.get_system_settings("logout_on_password_reset"))),
    )
    # As Frappe's update_password: clear the key and the redirect, run the apps' hooks,
    # and mark the reset (it also ends an expired password).
    user_doc, _ = reset_user_data(user)
    user_doc.validate_reset_password()
    frappe.db.set_value("User", user, "last_password_reset_date", today())
    frappe.db.set_value("User", user, "reset_password_key", "")
    audit.record("password_reset_completed", category="security", user=user)
    login_manager.login_as(user)


def _account_for_key(key: str) -> str:
    """The enabled account KEY belongs to; otherwise one answer for every case."""
    found = _get_user_for_update_password(key, None)
    user: str | None = None if found.get("message") else found.get("user")
    if (
        not user
        or user in frappe.STANDARD_USERS
        or not frappe.db.get_value("User", user, "enabled")
    ):
        _record_and_commit("password_reset_key_refused", "Guest", {"known": bool(user)})
        raise AuthErrors.RESET_LINK_INVALID()
    return user


def _check_policy(user: str, password: str) -> None:
    """Frappe's password policy, with USER's own details as the words to avoid."""
    inputs = frappe.db.get_value("User", user, _POLICY_INPUTS)
    result = test_password_strength(password, user_data=inputs) or {}
    feedback = result.get("feedback") or {}
    if not feedback or feedback.get("password_policy_validation_passed"):
        return
    parts = [feedback.get("warning") or "", *(feedback.get("suggestions") or [])]
    hint = " ".join(str(part).strip() for part in parts if part).strip()
    hint = hint or frappe._("Better add a few more letters or another word")
    raise AuthErrors.PASSWORD_TOO_WEAK(
        hint=hint,
        fields=[FieldError("password", AuthErrors.PASSWORD_TOO_WEAK.code, {"hint": hint})],
    )


def _record_and_commit(event: str, user: str, data: dict[str, Any] | None = None) -> None:
    """Record a security event that must outlive the failed request: the API layer rolls
    back on every error, so commit it first, as Frappe does for its failed-login log."""
    audit.record(event, category="security", user=user, data=data)
    frappe.db.commit()  # nosemgrep: the security event must survive the rollback


# --- Session lifetimes (SEC-BASE-003) ---------------------------------------------------


def lifetime_minutes(user_type: str | None) -> int:
    """The inactivity lifetime of a session of a user of USER_TYPE, in minutes."""
    current = settings()
    if user_type == "Website User":
        minutes = current.session_minutes_website_users
    else:
        minutes = current.session_minutes_system_users
    return max(minutes, MIN_SESSION_MINUTES)


def as_expiry(minutes: int) -> str:
    """MINUTES as Frappe's `session_expiry` ("HH:MM:SS")."""
    return f"{minutes // 60:02d}:{minutes % 60:02d}:00"


def enforce_lifetime() -> None:
    """End the request's session when it was inactive for longer than its user's lifetime
    (hooks.py: before_request, through the request hooks)."""
    session = getattr(frappe.local, "session_obj", None)
    if session is None or not session.sid or session.user == "Guest":
        return
    data = session.data.data
    last = data.get("last_updated")
    if not last:
        return
    idle = time_diff_in_seconds(now_datetime(), last)
    if idle > lifetime_minutes(data.get("user_type")) * 60:
        delete_session(sid_hash=session.sid_hash, reason="Session Expired")
        raise frappe.SessionExpired


def sync_site_lifetime() -> None:
    """Keep System Settings' `session_expiry` at the longest platform lifetime, and sessions
    ending on a password reset (SEC-BASE-003)."""
    longest = max(lifetime_minutes("System User"), lifetime_minutes("Website User"))
    # Set directly: a site whose setup wizard has not run cannot save System Settings yet.
    frappe.db.set_single_value(
        "System Settings",
        {"session_expiry": as_expiry(longest), "logout_on_password_reset": 1},
    )
