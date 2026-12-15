"""Changing your own language: enabled languages only, audited, never for guests."""

import json
from typing import Any

import frappe
from frappe.tests import IntegrationTestCase

from tcf_core.account import api
from tcf_core.sdk.api import registry
from tcf_core.sdk.testing import make_user


def error(response: Any) -> dict[str, Any]:
    body: dict[str, Any] = json.loads(response.get_data())["error"]
    return body


class TestAccountApi(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def setUp(self) -> None:
        self.user = make_user("account-language@example.com")
        frappe.db.set_value("User", self.user, "language", "en")
        frappe.db.set_value("Language", "it", "enabled", 1)
        frappe.db.set_value("Language", "fr", "enabled", 0)

    def test_be_api_001_set_language_is_a_portal_write(self) -> None:
        self.assertEqual(registry["tcf_core.account.api.set_language"], "portal")
        self.assertEqual(
            frappe.allowed_http_methods_for_whitelisted_func[api.set_language], ["POST"]
        )
        with self.set_user("Guest"):
            self.assertEqual(error(api.set_language(code="it"))["code"], "core.session_expired")

    def test_users_change_their_own_language_and_it_is_audited(self) -> None:
        with self.set_user(self.user):
            self.assertIsNone(api.set_language(code="it"))
        self.assertEqual(frappe.db.get_value("User", self.user, "language"), "it")
        event = frappe.get_last_doc("Audit Event", filters={"event": "language_changed"})
        self.assertEqual(json.loads(event.data), {"from": "en", "to": "it"})

    def test_only_enabled_languages_are_accepted(self) -> None:
        with self.set_user(self.user):
            body = error(api.set_language(code="fr"))
        self.assertEqual(body["code"], "core.account.language_unavailable")
        # The failed call rolls back (setUp's values too): the language was not set.
        self.assertNotEqual(frappe.db.get_value("User", self.user, "language"), "fr")
