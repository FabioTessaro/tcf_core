"""Login, lockout and the password-reset request (BE-API-022, SEC-AUD-001)."""

import json
from collections.abc import Iterator
from contextlib import contextmanager
from unittest.mock import MagicMock, patch

import frappe
from frappe.auth import LoginManager
from frappe.tests import IntegrationTestCase
from frappe.utils.password import update_password

from tcf_core.auth import service
from tcf_core.auth.errors import AuthErrors
from tcf_core.auth.patches.apply_security_settings import execute as apply_security_settings
from tcf_core.sdk.errors import AppError
from tcf_core.sdk.testing import make_user

PASSWORD = "Correct-Horse-7-Battery"  # noqa: S105  # test fixture, not a secret


def last_event() -> frappe._dict:
    # perm-bypass: the tests read what the audit service wrote.
    return frappe.get_all("Audit Event", fields=["*"], order_by="seq desc", limit=1)[0]


@contextmanager
def manager() -> Iterator[tuple[LoginManager, MagicMock]]:
    """A LoginManager outside a request: post_login (session, cookies) is a mock."""
    login_manager = LoginManager.__new__(LoginManager)
    login_manager.user = None
    with patch.object(LoginManager, "post_login") as post_login:
        yield login_manager, post_login


class TestAuthService(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    @classmethod
    def setUpClass(cls) -> None:
        super().setUpClass()
        apply_security_settings()
        cls.user = make_user("auth-member@example.com", website_user=True)
        update_password(cls.user, PASSWORD)

    def setUp(self) -> None:
        # Frappe commits its failed-login log, and so do the lockout events: keep the
        # tests' changes in their transaction.
        commit = patch.object(frappe.db, "commit")
        commit.start()
        self.addCleanup(commit.stop)
        frappe.db.set_value("User", self.user, "enabled", 1)
        frappe.local.request_ip = "203.0.113.7"
        for key in ("login_failed_count", "login_failed_time"):
            frappe.cache.delete_value(key)
            self.addCleanup(frappe.cache.delete_value, key)

    def code(self, email: str, password: str) -> str:
        with manager() as (login_manager, _):
            try:
                service.login(login_manager, email, password)
            except AppError as error:
                return error.code.code
        return "ok"

    def test_be_api_022_frappe_checks_the_credentials_and_makes_the_session(self) -> None:
        with manager() as (login_manager, post_login):
            service.login(login_manager, self.user, PASSWORD)
            post_login.assert_called_once()
        self.assertEqual(login_manager.user, self.user)

    def test_be_api_022_wrong_and_unknown_accounts_get_the_same_answer(self) -> None:
        self.assertEqual(self.code(self.user, "wrong"), AuthErrors.INVALID_CREDENTIALS.code)
        event = last_event()
        self.assertEqual(event.event, "login_failed")
        self.assertEqual(
            self.code("nobody@example.com", "wrong"), AuthErrors.INVALID_CREDENTIALS.code
        )
        frappe.db.set_value("User", self.user, "enabled", 0)
        self.assertEqual(self.code(self.user, PASSWORD), AuthErrors.INVALID_CREDENTIALS.code)

    def test_sec_base_002_the_account_locks_after_repeated_failures(self) -> None:
        # Frappe locks once the failures exceed the allowed attempts: the 7th try with 5.
        codes = [self.code(self.user, "wrong") for _ in range(7)]
        self.assertEqual(codes[:6], [AuthErrors.INVALID_CREDENTIALS.code] * 6)
        self.assertEqual(codes[6], AuthErrors.ACCOUNT_LOCKED.code)
        event = last_event()
        self.assertEqual((event.event, event.user), ("login_locked", "Guest"))
        self.assertEqual(json.loads(event.data), {"username": self.user})

    def test_be_api_022_a_reset_request_says_nothing_about_the_account(self) -> None:
        with patch("frappe.core.doctype.user.user.User._reset_password") as reset:
            service.request_password_reset(self.user)
            reset.assert_called_once_with(send_email=True)
            service.request_password_reset("nobody@example.com")
            service.request_password_reset("Administrator")
            reset.assert_called_once()
        event = last_event()
        self.assertEqual(event.event, "password_reset_requested")
        self.assertEqual(json.loads(event.data), {"sent": False, "username": "Administrator"})

    def test_be_api_022_a_reset_email_that_fails_is_logged_not_reported(self) -> None:
        failing = MagicMock(side_effect=frappe.OutgoingEmailError("no mail server"))
        with patch("frappe.core.doctype.user.user.User._reset_password", failing):
            service.request_password_reset(self.user)
        self.assertTrue(
            frappe.db.exists("Error Log", {"method": "Password reset email could not be sent"})
        )
