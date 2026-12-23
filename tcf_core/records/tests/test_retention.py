"""Retention declarations and controlled records (guide 304, SEC-REC-001, 002, 005)."""

import frappe
from frappe.tests import IntegrationTestCase
from pydantic import ValidationError

from tcf_core.records import retention
from tcf_core.sdk import records
from tcf_core.sdk.errors import AppError
from tcf_core.sdk.records import Retention
from tcf_core.sdk.testing import make_party, make_security_incident


class TestDeclarations(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def test_sec_rec_001_core_declares_every_business_doctype(self) -> None:
        self.assertEqual(retention.problems("tcf_core"), [])
        self.assertIn("security-incident", retention.classes("tcf_core"))

    def test_sec_rec_002_a_status_declaration_names_its_states(self) -> None:
        with self.assertRaises(ValidationError):
            Retention(retention_class="x", declared_at="status")
        with self.assertRaises(ValidationError):
            Retention(retention_class="x", declared_at="creation", states=frozenset({"Closed"}))
        with self.assertRaises(ValidationError):
            Retention(retention_class="x", declared_at="never")
        with self.assertRaises(ValidationError):
            Retention(retention_class="Not A Code", declared_at="creation")


class TestControlledRecords(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def tearDown(self) -> None:
        frappe.db.rollback()

    def test_sec_rec_005_a_declared_record_cannot_be_deleted(self) -> None:
        name = make_security_incident("T Retention incident")
        doc = frappe.get_doc("Security Incident", name)
        self.assertFalse(records.is_declared(doc))
        frappe.db.set_value("Security Incident", name, "status", "Closed")
        doc = frappe.get_doc("Security Incident", name)
        self.assertTrue(records.is_declared(doc))
        with self.assertRaises(AppError) as caught:
            frappe.delete_doc("Security Incident", name)
        self.assertEqual(caught.exception.code.code, "core.records.declared_record")

    def test_sec_rec_005_an_undeclared_record_can_be_deleted(self) -> None:
        name = make_security_incident("T Open incident")
        frappe.delete_doc("Security Incident", name)
        self.assertFalse(frappe.db.exists("Security Incident", name))

    def test_sec_rec_002_master_data_is_never_declared(self) -> None:
        party = frappe.get_doc("Party", make_party("T Retention party"))
        self.assertFalse(records.is_declared(party))
