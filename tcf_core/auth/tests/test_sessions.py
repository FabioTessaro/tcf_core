"""Session lifetimes and invalidation (SEC-BASE-003)."""

from datetime import timedelta
from unittest.mock import patch

import frappe
from frappe.sessions import Session
from frappe.tests import IntegrationTestCase
from frappe.utils import now_datetime

from tcf_core.auth import events, service
from tcf_core.auth.constants import MIN_SESSION_MINUTES
from tcf_core.interface.settings import settings as core_settings
from tcf_core.sdk.roles import AUDITOR
from tcf_core.sdk.testing import make_user

EXTERNAL = "t-session-ext@example.com"
STAFF = "t-session-staff@example.com"


def fake_session(user_type: str, idle_minutes: int) -> frappe._dict:
    last = now_datetime() - timedelta(minutes=idle_minutes)
    return frappe._dict(
        sid="t-sid",
        sid_hash="t-sid-hash",
        user=STAFF,
        data=frappe._dict(data=frappe._dict(last_updated=str(last), user_type=user_type)),
    )


class TestSessions(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def setUp(self) -> None:
        self.previous = (
            getattr(frappe.local, "session_obj", None),
            frappe.local.session,
        )

    def tearDown(self) -> None:
        frappe.local.session_obj, frappe.local.session = self.previous

    def test_sec_base_003_lifetimes_by_kind_of_user(self) -> None:
        self.assertEqual(service.lifetime_minutes("System User"), 480)
        self.assertEqual(service.lifetime_minutes("Website User"), 120)
        self.assertEqual(service.as_expiry(120), "02:00:00")

    def test_sec_base_003_a_lifetime_is_never_shorter_than_the_minimum(self) -> None:
        settings = core_settings().model_copy(update={"session_minutes_website_users": 1})
        with patch.object(service, "settings", return_value=settings):
            self.assertEqual(service.lifetime_minutes("Website User"), MIN_SESSION_MINUTES)

    def test_sec_base_003_frappe_s_lifetime_is_the_longest_and_resets_end_sessions(self) -> None:
        service.sync_site_lifetime()
        self.assertEqual(
            frappe.db.get_single_value("System Settings", "session_expiry"), "08:00:00"
        )
        self.assertEqual(
            frappe.db.get_single_value("System Settings", "logout_on_password_reset"), 1
        )

    def test_sec_base_003_a_new_session_gets_its_user_s_lifetime(self) -> None:
        make_user(EXTERNAL, website_user=True)
        frappe.local.request_ip = "127.0.0.1"
        # A sid in form_dict keeps Session() off the request object, which tests do not bind.
        frappe.form_dict["sid"] = "Guest"
        session = Session(user=EXTERNAL, resume=False, full_name="T", user_type="Website User")
        frappe.local.session_obj = session
        events.on_session_creation(None)
        stored = frappe.cache.hget("session", session.sid_hash)
        self.assertEqual(stored["session_expiry"], "02:00:00")

    def test_sec_base_003_an_inactive_session_ends(self) -> None:
        with patch.object(service, "delete_session") as delete:
            frappe.local.session_obj = fake_session("Website User", idle_minutes=60)
            service.enforce_lifetime()  # within two hours
            delete.assert_not_called()
            frappe.local.session_obj = fake_session("Website User", idle_minutes=150)
            with self.assertRaises(frappe.SessionExpired):
                service.enforce_lifetime()
            delete.assert_called_once_with(sid_hash="t-sid-hash", reason="Session Expired")
            frappe.local.session_obj = fake_session("System User", idle_minutes=150)
            service.enforce_lifetime()  # within eight hours

    def test_sec_base_003_changed_roles_end_the_user_s_sessions(self) -> None:
        make_user(STAFF)
        with patch.object(events, "clear_sessions") as clear:
            user = frappe.get_doc("User", STAFF)
            user.add_roles(AUDITOR)
            clear.assert_called_once_with(user=STAFF, force=True)

    def test_sec_base_003_a_new_password_ends_the_other_sessions(self) -> None:
        user = frappe.get_doc("User", make_user(STAFF))
        user.new_password = frappe.generate_hash(length=24)
        events.on_user_validate(user)
        self.assertEqual(user.logout_all_sessions, 1)
