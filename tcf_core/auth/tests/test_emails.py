"""Account emails in the recipient's language (BE-I18N-003)."""

from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase

from tcf_core.auth.user import recipient_language
from tcf_core.sdk.testing import make_user

USER = "t-mail-language@example.com"


class TestEmailLanguage(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def setUp(self) -> None:
        frappe.set_user("Administrator")
        make_user(USER)
        frappe.db.set_value("User", USER, "language", "it")
        frappe.clear_document_cache("User", USER)

    def test_be_i18n_003_a_reset_email_is_in_the_recipient_s_language(self) -> None:
        seen: list[tuple[str, str]] = []

        def sendmail(**kwargs: object) -> None:
            seen.append((frappe.local.lang, str(kwargs["subject"])))

        frappe.local.lang = "en"
        with patch.object(frappe, "sendmail", side_effect=sendmail):
            frappe.get_doc("User", USER).password_reset_mail("https://example.com/reset")
        self.assertEqual(seen[0][0], "it")
        self.assertEqual(seen[0][1], frappe._("Password Reset", lang="it"))
        self.assertEqual(frappe.local.lang, "en")  # the sender's language is put back

    def test_be_i18n_003_without_a_language_the_site_s_is_used(self) -> None:
        frappe.db.set_value("User", USER, "language", None)
        frappe.clear_document_cache("User", USER)
        site = frappe.get_system_settings("language") or "en"
        self.assertEqual(recipient_language(USER), site)
