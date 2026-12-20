"""Personal-data declarations, redaction and data-subject requests (guide 305)."""

import json

import frappe
from frappe.tests import IntegrationTestCase
from pydantic import BaseModel, ValidationError

from tcf_core.privacy import inventory
from tcf_core.privacy.declarations import Inventory, PersonalField
from tcf_core.sdk import privacy
from tcf_core.sdk.privacy import DataSubject
from tcf_core.sdk.privacy_export import render
from tcf_core.sdk.testing import (
    make_identifier_type,
    make_legal_hold,
    make_member,
    make_party,
    make_user,
)

USER = "t-privacy@example.com"


class MemberOut(BaseModel):
    user: str
    email: str = privacy.pii()
    title: str


class TestDeclarations(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def test_sec_priv_001_core_declares_every_doctype(self) -> None:
        self.assertEqual(inventory.problems("tcf_core"), [])
        names = {d.name for d in inventory.doctypes("tcf_core")}
        declared = {e.doctype.name for e in inventory.declared("tcf_core")}
        framework = {e.doctype.name for e in inventory.framework_declared("tcf_core")}
        self.assertEqual(names, declared - framework)
        self.assertEqual(framework, {"User"})

    def test_sec_priv_004_keeping_a_record_needs_a_reason(self) -> None:
        with self.assertRaises(ValidationError):
            Inventory(
                purpose="p",
                legal_basis="contract",
                fields={"x": PersonalField(category="identification")},
                erasure="retain",
            )

    def test_sec_priv_001_the_record_of_processing_lists_core_s_personal_data(self) -> None:
        entries = {e["doctype"]: e for e in privacy.record_of_processing(["tcf_core"])}
        self.assertEqual(entries["Party Member"]["fields"]["user"]["subject"], "user")
        self.assertEqual(entries["Audit Event"]["erasure"], "retain")
        self.assertEqual(entries["Party Identifier"]["erasure"], "with its parent")
        self.assertNotIn("Party Type", entries)

    def test_sec_priv_001_the_export_is_deterministic(self) -> None:
        first = render("tcf_core")
        self.assertEqual(first, render("tcf_core"))
        self.assertEqual(json.loads(first)["app"], "tcf_core")

    def test_sec_priv_002_pii_marks_the_schema_field(self) -> None:
        self.assertTrue(privacy.is_pii(MemberOut, "email"))
        self.assertFalse(privacy.is_pii(MemberOut, "title"))
        self.assertIs(MemberOut.model_json_schema()["properties"]["email"]["pii"], True)


class TestRedaction(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def test_sec_priv_003_marked_fields_and_personal_names_are_redacted(self) -> None:
        model = MemberOut(user="u1", email="a@example.com", title="Buyer")
        self.assertEqual(
            privacy.redact("member", model),
            {"user": "u1", "email": privacy.REDACTED, "title": "Buyer"},
        )
        self.assertEqual(privacy.redact("email", "a@example.com"), privacy.REDACTED)
        self.assertEqual(
            privacy.redact("rows", [{"full_name": "A B", "count": 2}]),
            [{"full_name": privacy.REDACTED, "count": 2}],
        )
        self.assertEqual(privacy.redact("user", "a@example.com"), "a@example.com")  # an id


class TestDataSubjectRequests(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def setUp(self) -> None:
        make_user(USER, website_user=True)
        make_identifier_type("t_vat", label="VAT")
        self.party = make_party(
            "T Person",
            kind="Person",
            identifiers=[{"identifier_type": "t_vat", "value": "IT123"}],
        )
        self.member = make_member(USER, self.party)

    def test_sec_priv_004_a_user_s_records_are_located(self) -> None:
        found = {(r.doctype, r.name) for r in privacy.locate(DataSubject(kind="user", id=USER))}
        self.assertIn(("Party Member", self.member), found)

    def test_sec_priv_004_a_party_s_records_are_located_and_exported(self) -> None:
        subject = DataSubject(kind="party", id=self.party)
        found = {(r.doctype, r.name) for r in privacy.locate(subject)}
        self.assertIn(("Party", self.party), found)
        exported = privacy.export(subject, reason="Access request")
        record = exported["records"]["Party"][0]
        self.assertEqual(record["party_name"], "T Person")
        self.assertEqual(record["identifiers"]["rows"], [{"value": "IT123"}])
        self.assertTrue(
            frappe.db.exists("Audit Event", {"event": "personal_data_exported", "category": "read"})
        )

    def test_sec_priv_004_erasure_deletes_anonymises_and_retains_as_declared(self) -> None:
        privacy.erase(DataSubject(kind="user", id=USER), reason="Erasure request")
        self.assertFalse(frappe.db.exists("Party Member", self.member))
        # The audit trail naming the user is retained.
        self.assertTrue(frappe.db.exists("Audit Event", {"user": "Administrator"}))
        outcomes = privacy.erase(DataSubject(kind="party", id=self.party), reason="Erasure")
        self.assertEqual([(o.doctype, o.outcome) for o in outcomes], [("Party", "anonymised")])
        party = frappe.get_doc("Party", self.party)
        self.assertTrue(party.party_name.startswith("anonymised-"))
        self.assertTrue(party.identifiers[0].value.startswith("anonymised-"))
        event = frappe.get_last_doc("Audit Event", filters={"event": "personal_data_anonymised"})
        self.assertNotIn("T Person", event.data or "")
        self.assertNotIn("IT123", event.data or "")

    def test_sec_priv_004_an_erased_account_is_anonymised_and_disabled(self) -> None:
        frappe.db.set_value("User", USER, {"phone": "+39 02 1234", "bio": "About me"})
        subject = DataSubject(kind="user", id=USER)
        self.assertIn(("User", USER), {(r.doctype, r.name) for r in privacy.locate(subject)})
        outcomes = {(o.doctype, o.outcome) for o in privacy.erase(subject, reason="Erasure")}
        self.assertIn(("User", "anonymised"), outcomes)
        user = frappe.db.get_value(
            "User", USER, ["enabled", "first_name", "phone", "bio", "email"], as_dict=True
        )
        self.assertEqual(user.enabled, 0)
        self.assertTrue(user.first_name.startswith("anonymised-"))
        self.assertTrue(user.email.startswith("anonymised-"))
        self.assertIsNone(user.phone)
        self.assertIsNone(user.bio)
        self.assertTrue(frappe.db.exists("User", USER))  # the id the audit trail names

    def test_sec_rec_004_a_held_record_is_not_erased(self) -> None:
        make_legal_hold(
            title="T Hold",
            scope_type="Record",
            reference_doctype="Party",
            reference_name=self.party,
        )
        outcomes = privacy.erase(DataSubject(kind="party", id=self.party), reason="Erasure")
        self.assertEqual([o.outcome for o in outcomes], ["held"])
        self.assertEqual(frappe.db.get_value("Party", self.party, "party_name"), "T Person")
