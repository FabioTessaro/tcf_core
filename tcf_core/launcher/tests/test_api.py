"""The app-list method: session required, the user's apps only (CT-REG-001)."""

import json
from typing import Any
from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase

from tcf_core.launcher import api, service
from tcf_core.sdk import preferences
from tcf_core.sdk.api import registry
from tcf_core.sdk.testing import make_user

ENTRIES = [
    {
        "id": "hr",
        "title": "hr.app.title",
        "icon": "group",
        "route": "/hr",
        "roles": ["Website Manager"],
    },
    {
        "id": "it",
        "title": "it.app.title",
        "icon": "dns",
        "route": "/it",
        "roles": ["System Manager"],
    },
]


_get_hooks = frappe.get_hooks


def hooks(entries: list[dict[str, Any]]) -> Any:
    """frappe.get_hooks with ENTRIES as portal_apps; other hooks as they are."""
    return patch(
        "frappe.get_hooks",
        side_effect=lambda name=None, *a, **k: (
            entries if name == "portal_apps" else _get_hooks(name, *a, **k)
        ),
    )


class TestLauncherApi(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def test_ct_reg_001_the_app_list_is_a_portal_read(self) -> None:
        self.assertEqual(registry["tcf_core.launcher.api.list_apps"], "portal")
        with self.set_user("Guest"):
            body: dict[str, Any] = json.loads(api.list_apps().get_data())["error"]
        self.assertEqual(body["code"], "core.session_expired")

    def test_ct_reg_001_users_see_the_apps_of_their_roles(self) -> None:
        user = make_user("launcher-hr@example.com", roles=["Website Manager"])
        with self.set_user(user), hooks(ENTRIES):
            result = api.list_apps()
        self.assertEqual(
            result,
            {
                "apps": [{"id": "hr", "title": "hr.app.title", "icon": "group", "route": "/hr"}],
                "recent": [],
            },
        )

    def test_ct_reg_001_no_entries_no_apps(self) -> None:
        with self.set_user("Administrator"), hooks([]):
            self.assertEqual(api.list_apps(), {"apps": [], "recent": []})


MANY = [
    {
        "id": f"app{n}",
        "title": f"app{n}.title",
        "icon": "apps",
        "route": f"/app{n}",
        "roles": ["Website Manager"],
    }
    for n in range(6)
]


class TestRecentApps(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def setUp(self) -> None:
        self.user = make_user("launcher-recent@example.com", roles=["Website Manager"])

    def tearDown(self) -> None:
        preferences.set(service.RECENT_KEY, None, user=self.user)

    def _open(self, app_id: str) -> Any:
        with self.set_user(self.user), hooks(MANY + ENTRIES):
            return api.record_opened(id=app_id)

    def _recent(self) -> list[str]:
        with self.set_user(self.user), hooks(MANY + ENTRIES):
            return list(api.list_apps()["recent"])

    def test_recording_is_a_portal_write(self) -> None:
        self.assertEqual(registry["tcf_core.launcher.api.record_opened"], "portal")

    def test_the_last_opened_comes_first_once_and_at_most_four_are_kept(self) -> None:
        for app_id in ["app0", "app1", "app2", "app0", "app3", "app4"]:
            self._open(app_id)
        self.assertEqual(self._recent(), ["app4", "app3", "app0", "app2"])

    def test_an_app_the_user_may_not_see_is_refused(self) -> None:
        body: dict[str, Any] = json.loads(self._open("it").get_data())["error"]
        self.assertEqual(body["code"], "core.launcher.app_unavailable")
        self.assertEqual(self._recent(), [])

    def test_an_app_no_longer_visible_drops_out(self) -> None:
        self._open("app0")
        self._open("app1")
        with self.set_user(self.user), hooks(MANY[1:]):
            self.assertEqual(api.list_apps()["recent"], ["app1"])

    def test_recent_apps_are_per_user(self) -> None:
        self._open("app0")
        other = make_user("launcher-other@example.com", roles=["Website Manager"])
        with self.set_user(other), hooks(MANY):
            self.assertEqual(api.list_apps()["recent"], [])
