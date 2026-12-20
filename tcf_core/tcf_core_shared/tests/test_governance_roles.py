"""The governance roles and what they may open in core (SYS-APP-010, SEC-MOD-007)."""

import frappe
from frappe.tests import IntegrationTestCase

from tcf_core.sdk.roles import (
    AUDITOR,
    INTEGRATION_MANAGER,
    PLATFORM_ADMINISTRATOR,
    SECURITY_MANAGER,
)
from tcf_core.sdk.testing import make_user
from tcf_core.tcf_core_shared.patches.create_governance_roles import ROLES, execute

SETTINGS = "Core Settings"


def can(role: str, doctype: str, ptype: str) -> bool:
    user = make_user(f"t-{role.lower().replace(' ', '-')}@example.com", roles=[role])
    return bool(frappe.has_permission(doctype, ptype, user=user))


def permlevels(role: str, ptype: str) -> list[int]:
    user = make_user(f"t-{role.lower().replace(' ', '-')}@example.com", roles=[role])
    frappe.set_user(user)
    try:
        return sorted(frappe.get_meta(SETTINGS).get_permlevel_access(ptype))
    finally:
        frappe.set_user("Administrator")


class TestGovernanceRoles(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def test_sys_app_010_the_roles_exist_as_employee_roles(self) -> None:
        execute()  # idempotent
        for name in ROLES:
            self.assertEqual(frappe.db.get_value("Role", name, "desk_access"), 1, name)

    def test_platform_administrator_edits_core_settings_but_not_file_tightening(self) -> None:
        self.assertTrue(can(PLATFORM_ADMINISTRATOR, SETTINGS, "write"))
        self.assertEqual(permlevels(PLATFORM_ADMINISTRATOR, "write"), [0])
        self.assertEqual(permlevels(PLATFORM_ADMINISTRATOR, "read"), [0, 1])

    def test_security_manager_edits_file_tightening_and_classification(self) -> None:
        self.assertEqual(permlevels(SECURITY_MANAGER, "write"), [1])
        self.assertTrue(can(SECURITY_MANAGER, "Classification Level", "write"))
        self.assertTrue(can(SECURITY_MANAGER, "Classification Authorisation", "create"))
        self.assertTrue(can(SECURITY_MANAGER, "Security Incident", "create"))

    def test_integration_manager_edits_clients(self) -> None:
        self.assertTrue(can(INTEGRATION_MANAGER, "Integration Client", "write"))
        self.assertFalse(can(INTEGRATION_MANAGER, SETTINGS, "write"))

    def test_sec_aud_011_the_auditor_reads_the_configuration_and_edits_nothing(self) -> None:
        for doctype in (
            SETTINGS,
            "Classification Level",
            "Classification Authorisation",
            "Integration Client",
            "Retention Class",
            "Legal Hold",
            "Party Type",
            "Identifier Type",
            "Party",
            "Party Member",
            "Security Incident",
        ):
            self.assertTrue(can(AUDITOR, doctype, "read"), doctype)
            self.assertFalse(can(AUDITOR, doctype, "write"), doctype)
        self.assertEqual(permlevels(AUDITOR, "read"), [0, 1])
