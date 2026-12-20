"""Integration clients' keys: rotation and revocation (BE-API-011, SEC-AUD-001)."""

import frappe
from frappe.tests import IntegrationTestCase
from frappe.utils.password import get_decrypted_password

from tcf_core.sdk import integration
from tcf_core.sdk.roles import INTEGRATION_MANAGER
from tcf_core.sdk.testing import (
    make_integration_client,
    make_member,
    make_party,
    make_user,
)

SERVICE = "t-keys-client@example.com"
MANAGER = "t-integration-manager@example.com"
OUTSIDER = "t-keys-outsider@example.com"


def events(doctype: str, name: str) -> list[str]:
    # perm-bypass: the tests read what the service wrote.
    found: list[str] = frappe.get_all(
        "Audit Event",
        filters={"ref_doctype": doctype, "ref_name": name},
        pluck="event",
        order_by="seq asc",
    )
    return found


class TestKeys(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    @classmethod
    def setUpClass(cls) -> None:
        super().setUpClass()
        frappe.set_user("Administrator")
        party = make_party("T Keys Supplier")
        make_member(SERVICE, party)
        cls.client = make_integration_client("T Keys Client", party=party, service_user=SERVICE)
        make_user(MANAGER, roles=[INTEGRATION_MANAGER])
        make_user(OUTSIDER)

    def setUp(self) -> None:
        frappe.set_user("Administrator")

    def tearDown(self) -> None:
        frappe.set_user("Administrator")

    def test_be_api_011_rotating_replaces_the_key_and_secret(self) -> None:
        before = events("Integration Client", self.client).count("key_rotated")
        frappe.set_user(MANAGER)
        first = integration.rotate_key(self.client, reason="Yearly")
        second = integration.rotate_key(self.client)
        self.assertNotEqual(first.api_key, second.api_key)
        frappe.set_user("Administrator")
        self.assertEqual(frappe.db.get_value("User", SERVICE, "api_key"), second.api_key)
        self.assertEqual(get_decrypted_password("User", SERVICE, "api_secret"), second.api_secret)
        self.assertEqual(events("Integration Client", self.client).count("key_rotated"), before + 2)
        self.assertIn("api_key_created", events("User", SERVICE))

    def test_be_api_011_revoking_removes_the_key(self) -> None:
        frappe.set_user(MANAGER)
        integration.rotate_key(self.client)
        integration.revoke_key(self.client)
        self.assertFalse(frappe.db.get_value("User", SERVICE, "api_key"))
        self.assertIn("key_revoked", events("Integration Client", self.client))

    def test_only_who_may_write_the_client_rotates_its_key(self) -> None:
        frappe.set_user(OUTSIDER)
        with self.assertRaises(frappe.PermissionError):
            integration.rotate_key(self.client)
