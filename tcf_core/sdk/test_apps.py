"""Launcher entries: validation and filtering by role (guide 33, CT-REG-001, CT-REG-004)."""

from unittest import TestCase

from tcf_core.sdk.apps import apps_for, declared_apps

HR = {"id": "hr", "title": "hr.app.title", "icon": "group", "route": "/hr", "roles": ["HR User"]}
QA = {
    "id": "quality",
    "title": "quality.app.title",
    "icon": "verified",
    "route": "/quality",
    "roles": ["Quality User", "HR User"],
}


class TestApps(TestCase):
    def test_ct_reg_malformed_entries_are_left_out(self) -> None:
        bad = [
            {**HR, "id": "Not An Id"},
            {**HR, "route": "/app/hr"},  # Desk, never the portal (SYS-ACC-007)
            {**HR, "roles": []},
            {**HR, "colour": "red"},
            "hr",
        ]
        self.assertEqual([a.id for a in declared_apps([*bad, QA])], ["quality"])

    def test_ct_reg_001_apps_are_filtered_by_role_in_declaration_order(self) -> None:
        self.assertEqual([a.id for a in apps_for(["HR User"], [HR, QA])], ["hr", "quality"])
        self.assertEqual([a.id for a in apps_for(["Quality User"], [HR, QA])], ["quality"])
        self.assertEqual(apps_for(["Guest"], [HR, QA]), [])

    def test_ct_reg_party_types_and_capabilities_stay_hidden_for_now(self) -> None:
        external = {**HR, "id": "supplier", "party_types": ["SUP"]}
        gated = {**HR, "id": "esign", "requires_capabilities": ["esign"]}
        self.assertEqual([a.id for a in apps_for(["HR User"], [external, gated, HR])], ["hr"])
