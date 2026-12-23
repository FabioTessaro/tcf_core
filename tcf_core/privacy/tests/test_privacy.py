"""Personal-data declarations, redaction and data-subject requests (guide 305)."""

import json
import shutil
import tempfile
from pathlib import Path
from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase
from pydantic import BaseModel, ValidationError

from tcf_core.audit import service as audit_service
from tcf_core.audit.constants import HASHED_FIELDS
from tcf_core.files.tests.utils import requires_store
from tcf_core.privacy import inventory, ledger
from tcf_core.privacy import render as privacy_render
from tcf_core.privacy import service as privacy_service
from tcf_core.privacy.declarations import Inventory, PersonalField
from tcf_core.sdk import privacy
from tcf_core.sdk.errors import AppError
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
        # The account is renamed to a pseudonym (ADR 0009); its records follow.
        self.assertFalse(frappe.db.exists("User", USER))
        renamed = frappe.get_last_doc("User", filters={"name": ["like", "erased-%"]})
        user = frappe.db.get_value(
            "User", renamed.name, ["enabled", "first_name", "phone", "bio", "email"], as_dict=True
        )
        self.assertEqual(user.enabled, 0)
        self.assertTrue(user.first_name.startswith("anonymised-"))
        self.assertEqual(user.email, renamed.name)
        self.assertIsNone(user.phone)
        self.assertIsNone(user.bio)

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


class TestErasureHardening(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def setUp(self) -> None:
        frappe.set_user("Administrator")
        make_user(USER, website_user=True)
        self.party = make_party("T Hardened Supplier")
        self.member = make_member(USER, self.party)
        self.subject = DataSubject(kind="user", id=USER)

    def tearDown(self) -> None:
        frappe.set_user("Administrator")
        frappe.db.rollback()

    def assertCode(self, code: str, action: object) -> None:  # noqa: N802
        with self.assertRaises(AppError) as caught:
            action()  # type: ignore[operator]
        self.assertEqual(caught.exception.code.code, code)

    def test_sec_priv_004_an_erased_account_keeps_its_id_in_the_audit_trail(self) -> None:
        frappe.set_user(USER)
        audit_service.record("t_privacy_probe", category="action")
        frappe.set_user("Administrator")
        privacy.erase(self.subject, reason="Erasure request")
        self.assertTrue(frappe.db.exists("Audit Event", {"event": "t_privacy_probe", "user": USER}))
        # The event is unchanged: its hash still matches (SEC-AUD-004).
        row = frappe.get_all(
            "Audit Event",
            filters={"event": "t_privacy_probe"},
            fields=["hash", *HASHED_FIELDS],
        )[0]
        self.assertEqual(audit_service.event_hash(row), row.hash)

    def test_sec_priv_004_exempt_records_are_retained(self) -> None:
        outcomes = privacy.erase(
            self.subject, "Erasure", exempt={f"Party Member/{self.member}": "Legal claims"}
        )
        member = next(o for o in outcomes if o.doctype == "Party Member")
        self.assertEqual((member.outcome, member.reason), ("retained", "Legal claims"))
        self.assertTrue(frappe.db.exists("Party Member", self.member))

    def test_sec_priv_004_erasing_again_finds_nothing(self) -> None:
        privacy.erase(self.subject, reason="Erasure request")
        self.assertEqual(privacy.erase(self.subject, reason="Erasure request"), [])

    def test_sec_priv_004_standard_accounts_and_the_last_admin_are_not_erased(self) -> None:
        self.assertCode(
            "core.privacy.standard_account",
            lambda: privacy.erase(DataSubject(kind="user", id="Administrator"), "x"),
        )
        admins = frappe.get_all("Has Role", filters={"role": "System Manager"}, pluck="parent")
        only = "t-only-admin@example.com"
        make_user(only, roles=["System Manager"])
        for name in set(admins) - {only, *frappe.STANDARD_USERS}:
            frappe.db.set_value("User", name, "enabled", 0)
        self.assertCode(
            "core.privacy.last_system_manager",
            lambda: privacy.erase(DataSubject(kind="user", id=only), "x"),
        )

    def test_sec_priv_004_a_controlled_record_is_not_deleted(self) -> None:
        with patch("tcf_core.privacy.service.is_declared", return_value=True):
            outcomes = privacy.erase(self.subject, reason="Erasure request")
        member = next(o for o in outcomes if o.doctype == "Party Member")
        self.assertNotEqual(member.outcome, "deleted")
        self.assertTrue(frappe.db.exists("Party Member", self.member))

    def test_sec_priv_004_the_export_redacts_other_people(self) -> None:
        other = "t-colleague@example.com"
        make_user(other, website_user=True)
        frappe.db.set_value("Party Member", self.member, "owner", other)
        record = privacy.export(self.subject)["records"]["Party Member"][0]
        self.assertEqual(record["user"], USER)
        inv = Inventory(
            purpose="p",
            legal_basis="contract",
            fields={
                "party": PersonalField(category="identification", subject="party"),
                "colleague": PersonalField(category="identification", subject="user"),
            },
        )
        person = make_party("T Person Two", kind="Person")
        values = privacy_service._redacted(
            {"party": person, "colleague": other}, ["party", "colleague"], inv, self.subject
        )
        self.assertEqual(values, {"party": privacy.REDACTED, "colleague": privacy.REDACTED})
        organisation = privacy_service._redacted(
            {"party": self.party}, ["party"], inv, self.subject
        )
        self.assertEqual(organisation["party"], self.party)

    def test_sec_priv_004_the_export_lists_files_and_the_person_s_actions(self) -> None:
        frappe.set_user(USER)
        audit_service.record("t_privacy_action", category="action")
        frappe.set_user("Administrator")
        exported = privacy.export(self.subject)
        self.assertIn("t_privacy_action", [e["event"] for e in exported["audit_events"]])
        self.assertNotIn("changes", exported["audit_events"][0])
        self.assertEqual(exported["files"], [])
        self.assertTrue(json.loads(privacy_render.render(exported, "json"))["records"])

    def test_sec_priv_004_erasures_are_replayed_after_a_restore(self) -> None:
        key = ledger.key("user", USER)
        self.assertEqual(key, ledger.key("user", USER.upper()))
        self.assertNotIn(USER, key)
        with tempfile.TemporaryDirectory() as folder:
            event = {
                "event": "personal_data_erased",
                "timestamp": "2026-12-20 10:00:00",
                "data": json.dumps({"subject": "user", "subject_key": key}),
            }
            (Path(folder) / "000001-000001.jsonl").write_text(json.dumps(event) + "\n")
            keys = ledger.keys_from_archive(Path(folder), since="2026-12-01")
            self.assertEqual(keys, {key})
            self.assertEqual(ledger.keys_from_archive(Path(folder), since="2027-01-01"), set())
        erased = privacy.replay_erasures(list(keys), "Replayed")
        self.assertEqual(erased, [("user", USER)])
        self.assertFalse(frappe.db.exists("User", USER))
        event = frappe.get_last_doc("Audit Event", filters={"event": "personal_data_erased"})
        self.assertEqual(json.loads(event.data)["subject_key"], key)


class TestExportFile(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def setUp(self) -> None:
        frappe.set_user("Administrator")
        make_user(USER, website_user=True)
        self.party = make_party("T Exported Supplier")
        make_member(USER, self.party)

    def tearDown(self) -> None:
        frappe.db.rollback()

    def test_sec_rec_006_the_access_export_is_a_pdf(self) -> None:
        if not shutil.which("wkhtmltopdf"):
            self.skipTest("wkhtmltopdf is not installed")
        # Frappe's PDF reads the built print stylesheet: a bench without built assets (CI)
        # cannot print any PDF.
        if not frappe.utils.get_assets_json():
            self.skipTest("the site's assets are not built")
        content = privacy_render.render(privacy.export(DataSubject(kind="user", id=USER)), "pdf")
        self.assertTrue(content.startswith(b"%PDF"))

    def test_sec_priv_004_the_export_is_stored_as_a_file_of_the_request(self) -> None:
        requires_store(self)
        ref = privacy.export_file(
            DataSubject(kind="user", id=USER),
            "Portability request",
            fmt="json",
            doctype="Party",
            name=self.party,
        )
        file = frappe.get_doc("File", ref.name)
        self.assertEqual(file.attached_to_name, self.party)
        self.assertTrue(file.file_name.endswith(".json"))
