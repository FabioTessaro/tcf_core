"""Contract test `retention` (guide 403 `classification_retention_pii`, its retention part;
guide 304): every business doctype of the platform's apps declares its retention class, and
the classes exist."""

import frappe
from frappe.tests import IntegrationTestCase

from tcf_core.records import retention
from tcf_core.tests.contract.apps import platform_apps


class TestRetention(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def test_sec_rec_001_every_business_doctype_declares_its_retention(self) -> None:
        for app in platform_apps():
            with self.subTest(app=app):
                self.assertEqual(retention.problems(app), [])

    def test_sec_rec_001_the_declared_classes_exist(self) -> None:
        for app in platform_apps():
            for code in sorted(retention.classes(app)):
                with self.subTest(app=app, code=code):
                    self.assertTrue(frappe.db.exists("Retention Class", code))
