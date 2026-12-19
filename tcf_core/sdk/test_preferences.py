"""The account's preference store (FE-SDK-004)."""

import frappe
from frappe.tests import IntegrationTestCase

from tcf_core.sdk import preferences
from tcf_core.sdk.testing import make_user


class TestPreferences(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def setUp(self) -> None:
        self.user = make_user("preferences@example.com")
        self.other = make_user("preferences-other@example.com")
        # Writes of earlier tests stay until the class ends: start each test empty.
        for user in (self.user, self.other):
            preferences.set_many(dict.fromkeys(preferences.all_for(user)), user=user)

    def test_fe_sdk_004_values_round_trip_per_user(self) -> None:
        preferences.set(
            "tcf_core.table.parts", {"order": ["a", "b"], "widths": {"a": 120}}, user=self.user
        )
        self.assertEqual(
            preferences.get("tcf_core.table.parts", user=self.user),
            {"order": ["a", "b"], "widths": {"a": 120}},
        )
        self.assertIsNone(preferences.get("tcf_core.table.parts", user=self.other))
        self.assertEqual(preferences.get("tcf_core.table.other", "x", user=self.user), "x")

    def test_fe_sdk_004_all_returns_only_the_users_preferences(self) -> None:
        preferences.set_many({"tcf_core.a.b": 1, "tcf_core.a.c": [True]}, user=self.user)
        frappe.defaults.set_user_default("not_a_preference", "1", user=self.user)
        self.assertEqual(
            preferences.all_for(self.user), {"tcf_core.a.b": 1, "tcf_core.a.c": [True]}
        )

    def test_fe_sdk_004_none_removes_a_preference(self) -> None:
        preferences.set("tcf_core.a.b", 1, user=self.user)
        preferences.set("tcf_core.a.b", None, user=self.user)
        self.assertEqual(preferences.all_for(self.user), {})

    def test_fe_sdk_004_keys_are_namespaced_by_app_and_feature(self) -> None:
        for key in ("recent", "tcf_core.recent", "ABC.a.b", "tcf_core..b", "tcf_core.a.b c"):
            with self.subTest(key=key), self.assertRaises(preferences.PreferenceError):
                preferences.set(key, 1, user=self.user)

    def test_fe_sdk_004_a_refused_batch_changes_nothing(self) -> None:
        big = "x" * (preferences.VALUE_MAX + 1)
        with self.assertRaises(preferences.PreferenceError):
            preferences.set_many({"tcf_core.a.b": 1, "tcf_core.a.c": big}, user=self.user)
        self.assertEqual(preferences.all_for(self.user), {})

    def test_fe_sdk_004_the_number_of_preferences_is_bounded(self) -> None:
        values = {f"tcf_core.many.k{i}": i for i in range(preferences.KEYS_MAX)}
        preferences.set_many(values, user=self.user)
        with self.assertRaises(preferences.PreferenceError):
            preferences.set("tcf_core.many.extra", 1, user=self.user)
        # Replacing one is fine at the limit.
        preferences.set_many({"tcf_core.many.k0": None, "tcf_core.many.extra": 1}, user=self.user)

    def test_fe_sdk_004_guests_have_no_preferences(self) -> None:
        with self.set_user("Guest"), self.assertRaises(preferences.PreferenceError):
            preferences.all_for()
