"""Contract test `personal_data` (guide 403 `classification_retention_pii`, its PII part;
guide 305): every doctype of the platform's apps declares its personal data, and the
declarations match the doctypes."""

from frappe.tests import IntegrationTestCase

from tcf_core.privacy import inventory
from tcf_core.tests.contract.apps import platform_apps


class TestPersonalData(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def test_sec_priv_001_every_doctype_declares_its_personal_data(self) -> None:
        for app in platform_apps():
            with self.subTest(app=app):
                self.assertTrue(inventory.doctypes(app), f"no doctype found in {app}")
                self.assertEqual(inventory.problems(app), [])

    def test_sec_priv_006_special_categories_have_a_dpia(self) -> None:
        # A doctype with special categories of data needs a DPIA reference in its app's docs/.
        for app in platform_apps():
            special = [e for e in inventory.record_of_processing([app]) if e["special_categories"]]
            if not special:
                continue
            dpias = list((inventory.app_root(app).parent / "docs").glob("**/dpia*"))
            with self.subTest(app=app):
                self.assertTrue(dpias, f"{app} processes special categories without a DPIA")
