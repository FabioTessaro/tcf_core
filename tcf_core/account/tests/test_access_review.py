"""The access review report (SEC-BASE-010)."""

from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase

from tcf_core.sdk import access, privacy
from tcf_core.sdk.access import AccessReviewRow
from tcf_core.sdk.roles import AUDITOR
from tcf_core.sdk.testing import make_member, make_party, make_user


class TestAccessReview(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def test_sec_base_010_every_account_with_roles_parties_and_last_login(self) -> None:
        make_user("t-review-staff@example.com", roles=[AUDITOR])
        party = make_party("T Review Supplier")
        make_member("t-review-ext@example.com", party)
        rows = {r.user: r for r in access.access_review()}
        self.assertNotIn("Guest", rows)
        self.assertIn("Administrator", rows)
        staff = rows["t-review-staff@example.com"]
        self.assertEqual(staff.roles, [AUDITOR])  # automatic roles left out
        self.assertEqual(staff.user_type, "System User")
        external = rows["t-review-ext@example.com"]
        self.assertEqual((external.user_type, external.parties), ("Website User", [party]))
        self.assertFalse(external.service_account)

    def test_sec_priv_002_the_full_name_is_personal_data(self) -> None:
        self.assertTrue(privacy.is_pii(AccessReviewRow, "full_name"))

    def test_fe_shell_010_a_new_account_gets_the_portal_s_set_password_link(self) -> None:
        user = make_user("t-review-new@example.com")
        with patch("tcf_core.auth.service.send_reset_link") as send:
            access.send_set_password_link(user)
        self.assertEqual(send.call_args.args[0].name, user)
        event = frappe.get_last_doc("Audit Event", filters={"event": "set_password_link_sent"})
        self.assertIn(user, event.data)
