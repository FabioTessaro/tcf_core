"""Login, lockout, the password-reset request and setting a new password (BE-API-022,
FE-SHELL-010, SEC-AUD-001)."""

import json
from collections.abc import Iterator
from contextlib import contextmanager
from typing import Any
from unittest.mock import MagicMock, patch
from urllib.parse import parse_qs, urlparse

import frappe
from frappe.auth import LoginManager
from frappe.core.doctype.user.user import User
from frappe.tests import IntegrationTestCase
from frappe.utils import add_days, now_datetime
from frappe.utils.password import check_password, update_password

from tcf_core.auth import service
from tcf_core.auth.errors import AuthErrors
from tcf_core.auth.patches.apply_security_settings import execute as apply_security_settings
from tcf_core.sdk.errors import AppError
from tcf_core.sdk.testing import captured_log, make_user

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
        with patch("tcf_core.auth.service.send_reset_link") as reset:
            service.request_password_reset(self.user)
            reset.assert_called_once()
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


STRONG = "Quiet-Lantern-84-Orchard"  # noqa: S105  # test fixture, not a secret


class TestSetPassword(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    @classmethod
    def setUpClass(cls) -> None:
        super().setUpClass()
        apply_security_settings()
        cls.user = make_user("auth-reset@example.com", website_user=True, first_name="Rosalind")

    def setUp(self) -> None:
        commit = patch.object(frappe.db, "commit")
        commit.start()
        self.addCleanup(commit.stop)
        frappe.db.set_value("User", self.user, "enabled", 1)
        update_password(self.user, PASSWORD)

    def key(self, *, expired: bool = False) -> str:
        """A reset key from the link the email would carry (as on a site with mail)."""
        with (
            patch.dict(frappe.conf, {"developer_mode": False}),
            patch.object(User, "password_reset_mail") as mail,
        ):
            service.send_reset_link(frappe.get_doc("User", self.user), expired=expired)
        link = urlparse(mail.call_args.args[0])
        self.assertEqual(link.path, service.SET_PASSWORD_PATH)
        query = parse_qs(link.query)
        self.assertEqual("expired" in query, expired)
        key: str = query["key"][0]
        return key

    def code(self, key: str, password: str) -> str:
        with manager() as (login_manager, _):
            try:
                service.set_password(login_manager, key, password)
            except AppError as error:
                return error.code.code
        return "ok"

    def test_fe_shell_010_the_email_leads_to_the_portal_page(self) -> None:
        self.key()
        self.key(expired=True)

    def test_sec_obs_005_without_a_mail_server_the_link_goes_to_the_dev_log_only(
        self,
    ) -> None:
        def send(developer_mode: bool) -> tuple[list[dict[str, Any]], bool]:
            with (
                patch.dict(frappe.conf, {"developer_mode": developer_mode}),
                captured_log("tcf_core.auth.dev_links") as lines,
                patch.object(User, "password_reset_mail") as mail,
            ):
                service.send_reset_link(frappe.get_doc("User", self.user))
            return lines, mail.called

        lines, mailed = send(developer_mode=True)
        self.assertFalse(mailed)  # it would fail without a mail server
        self.assertEqual(lines[0]["event"], "password_reset_link")
        self.assertEqual(lines[0]["account"], self.user)
        self.assertIn(service.SET_PASSWORD_PATH, lines[0]["link"])
        lines, mailed = send(developer_mode=False)
        self.assertEqual((lines, mailed), ([], True))

    def test_be_api_022_a_valid_key_sets_the_password_and_signs_in(self) -> None:
        key = self.key()
        self.assertEqual(service.check_reset_key(key), self.user)
        with manager() as (login_manager, post_login):
            service.set_password(login_manager, key, STRONG)
            post_login.assert_called_once()
        self.assertEqual(login_manager.user, self.user)
        self.assertEqual(check_password(self.user, STRONG), self.user)
        self.assertFalse(frappe.db.get_value("User", self.user, "reset_password_key"))
        event = last_event()
        self.assertEqual((event.event, event.user), ("password_reset_completed", self.user))

    def test_fe_shell_010_used_unknown_and_expired_keys_get_one_answer(self) -> None:
        invalid = AuthErrors.RESET_LINK_INVALID.code
        key = self.key()
        self.assertEqual(self.code(key, STRONG), "ok")
        self.assertEqual(self.code(key, STRONG), invalid)
        self.assertEqual(self.code("0" * 56, STRONG), invalid)
        key = self.key()
        frappe.db.set_value(
            "User", self.user, "last_reset_password_key_generated_on", add_days(now_datetime(), -2)
        )
        self.assertEqual(self.code(key, STRONG), invalid)
        event = last_event()
        self.assertEqual((event.event, event.user), ("password_reset_key_refused", "Guest"))

    def test_be_api_022_a_disabled_account_gets_the_same_answer(self) -> None:
        key = self.key()
        frappe.db.set_value("User", self.user, "enabled", 0)
        with self.assertRaises(AppError) as raised:
            service.check_reset_key(key)
        self.assertEqual(raised.exception.code, AuthErrors.RESET_LINK_INVALID)

    def test_be_api_022_frappe_policy_refuses_weak_passwords_and_the_own_name(self) -> None:
        key = self.key()
        for weak in ("password1", "Rosalind2026"):
            with manager() as (login_manager, _), self.assertRaises(AppError) as raised:
                service.set_password(login_manager, key, weak)
            error = raised.exception
            self.assertEqual(error.code, AuthErrors.PASSWORD_TOO_WEAK)
            self.assertEqual(error.fields[0].field, "password")
            self.assertTrue(error.params["hint"])
        # The key stays valid after a refused password.
        self.assertEqual(self.code(key, STRONG), "ok")
