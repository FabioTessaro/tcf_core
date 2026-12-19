"""Auth endpoints: guests may call login and the reset request, not logout (BE-API-022)."""

import json
from typing import Any
from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase

from tcf_core.auth import api
from tcf_core.sdk.api import registry


def error(response: Any) -> dict[str, Any]:
    body: dict[str, Any] = json.loads(response.get_data())["error"]
    return body


class TestAuthApi(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def test_be_api_022_login_and_reset_are_the_only_guest_methods(self) -> None:
        for name in ("login", "request_password_reset", "check_reset_key", "set_password"):
            self.assertEqual(registry[f"tcf_core.auth.api.{name}"], "guest")
        self.assertEqual(registry["tcf_core.auth.api.logout"], "portal")
        # POST only: reset keys never sit in a URL.
        methods = (api.login, api.logout, api.request_password_reset)
        for method in (*methods, api.check_reset_key, api.set_password):
            self.assertEqual(
                list(frappe.allowed_http_methods_for_whitelisted_func[method]), ["POST"]
            )

    def test_be_lay_005_input_is_validated(self) -> None:
        with self.set_user("Guest"):
            body = error(api.request_password_reset(email="not-an-email"))
        self.assertEqual(body["code"], "core.validation_failed")
        self.assertEqual(body["fields"][0]["field"], "email")

    def test_be_api_022_the_reset_request_answers_the_same_for_anyone(self) -> None:
        with self.set_user("Guest"), patch("tcf_core.auth.service.request_password_reset"):
            self.assertIsNone(api.request_password_reset(email="nobody@example.com"))

    def test_be_api_001_logout_needs_a_session(self) -> None:
        with self.set_user("Guest"):
            self.assertEqual(error(api.logout())["code"], "core.session_expired")

    def test_fe_shell_010_an_unknown_key_is_refused(self) -> None:
        with self.set_user("Guest"), patch.object(frappe.db, "commit"):
            body = error(api.check_reset_key(key="0" * 56))
        self.assertEqual(body["code"], "core.auth.reset_link_invalid")

    def test_be_lay_005_a_key_is_hex(self) -> None:
        with self.set_user("Guest"):
            body = error(api.set_password(key="not a key", password="x"))  # noqa: S106
        self.assertEqual(body["fields"][0]["field"], "key")
