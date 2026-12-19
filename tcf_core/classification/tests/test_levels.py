"""The classification levels (guide 23)."""

import frappe
from frappe.tests import IntegrationTestCase

from tcf_core.classification.constants import RECOMMENDED_LEVELS
from tcf_core.classification.errors import ClassificationErrors
from tcf_core.classification.patches.install_recommended_levels import execute
from tcf_core.sdk.errors import AppError


class TestClassificationLevels(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def test_the_recommended_levels_are_installed_and_never_overwritten(self) -> None:
        frappe.db.set_value("Classification Level", "confidential", "label", "Restricted")
        execute()
        levels = frappe.get_all("Classification Level", fields=["code", "rank"], order_by="rank")
        codes = [level.code for level in levels]
        self.assertLessEqual({level["code"] for level in RECOMMENDED_LEVELS}, set(codes))
        self.assertEqual(
            frappe.db.get_value("Classification Level", "confidential", "label"), "Restricted"
        )
        self.assertTrue(
            frappe.db.get_value("Classification Level", "export_controlled", "restricted_search")
        )

    def test_dom_cls_006_codes_follow_the_pattern_and_never_change(self) -> None:
        doc = frappe.get_doc(
            {"doctype": "Classification Level", "code": "Top Secret", "label": "T", "rank": 50}
        )
        with self.assertRaises(AppError) as caught:
            doc.insert()
        self.assertEqual(caught.exception.code, ClassificationErrors.CODE_INVALID)
        level = frappe.get_doc("Classification Level", "public")
        level.code = "open"
        with self.assertRaises(AppError) as caught:
            level.save()
        self.assertEqual(caught.exception.code, ClassificationErrors.CODE_IMMUTABLE)
