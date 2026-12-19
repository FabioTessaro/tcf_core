"""Changing your own language: enabled languages only, audited, never for guests."""

import json
from typing import Any

import frappe
from frappe.tests import IntegrationTestCase

from tcf_core.account import api, queries
from tcf_core.sdk import preferences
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
            list(frappe.allowed_http_methods_for_whitelisted_func[api.set_language]), ["POST"]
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


class TestPreferencesApi(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def setUp(self) -> None:
        self.user = make_user("account-preferences@example.com")
        preferences.set_many(dict.fromkeys(preferences.all_for(self.user)), user=self.user)

    def test_be_api_001_set_preferences_is_a_portal_write(self) -> None:
        self.assertEqual(registry["tcf_core.account.api.set_preferences"], "portal")
        self.assertEqual(
            list(frappe.allowed_http_methods_for_whitelisted_func[api.set_preferences]), ["POST"]
        )
        with self.set_user("Guest"):
            body = error(api.set_preferences(values={"tcf_core.a.b": 1}))
        self.assertEqual(body["code"], "core.session_expired")

    def test_fe_sdk_004_users_store_and_remove_their_preferences(self) -> None:
        with self.set_user(self.user):
            self.assertIsNone(api.set_preferences(values={"tcf_core.a.b": [1], "tcf_core.a.c": 2}))
            self.assertIsNone(api.set_preferences(values={"tcf_core.a.c": None}))
        self.assertEqual(preferences.all_for(self.user), {"tcf_core.a.b": [1]})

    def test_fe_sdk_004_invalid_keys_are_refused(self) -> None:
        with self.set_user(self.user):
            body = error(api.set_preferences(values={"bad key": 1}))
        self.assertEqual(body["code"], "core.account.preference_invalid")

    def test_ct_boot_001_preferences_reach_the_boot_data(self) -> None:
        preferences.set("tcf_core.a.b", {"x": 1}, user=self.user)
        with self.set_user(self.user):
            self.assertEqual(queries.portal_boot().preferences, {"tcf_core.a.b": {"x": 1}})
