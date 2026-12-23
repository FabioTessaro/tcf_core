"""The end-to-end accounts (BE-DATA-005, TST-DATA-002, TST-DATA-004)."""

from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase
from frappe.utils.password import check_password

from tcf_core.account import seed
from tcf_core.sdk import preferences


class TestAccountSeed(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def test_be_data_005_creates_the_accounts_with_the_e2e_password(self) -> None:
        with patch.dict(frappe.conf, {"allow_tests": 1}):
            seed.seed()
        for email in seed.INTERNAL:
            self.assertEqual(frappe.db.get_value("User", email, "user_type"), "System User")
        for email in seed.EXTERNAL:
            self.assertEqual(frappe.db.get_value("User", email, "user_type"), "Website User")
        for email in seed.ADMINS:
            self.assertIn("System Manager", frappe.get_roles(email))
        for email in (*seed.INTERNAL, *seed.EXTERNAL, *seed.ADMINS):
            self.assertEqual(check_password(email, seed.E2E_PASSWORD), email)

    def test_tst_data_004_running_again_resets_what_the_specs_change(self) -> None:
        with patch.dict(frappe.conf, {"allow_tests": 1}):
            seed.seed()
            email = seed.INTERNAL[0]
            frappe.db.set_value("User", email, {"enabled": 0, "language": "it"})
            preferences.set("tcf_core.appearance.theme", "dark", user=email)
            seed.seed()
        values = frappe.db.get_value(
            "User", email, ["enabled", "language", "simultaneous_sessions"], as_dict=True
        )
        self.assertEqual((values.enabled, values.language), (1, "en"))
        self.assertEqual(values.simultaneous_sessions, seed.SESSIONS)
        self.assertEqual(preferences.all_for(email), {})

    def test_be_data_005_never_on_a_site_without_allow_tests(self) -> None:
        with (
            patch.dict(frappe.conf, {"allow_tests": 0, "developer_mode": 1}),
            patch.object(seed, "make_user") as make_user,
        ):
            seed.seed()
        make_user.assert_not_called()
