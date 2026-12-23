"""Restriction of processing (GDPR Art. 18, SEC-PRIV-004, ADR 0009)."""

import frappe
from frappe.tests import IntegrationTestCase
from frappe.utils import now_datetime

from tcf_core.privacy import restriction
from tcf_core.sdk import privacy
from tcf_core.sdk.errors import AppError
from tcf_core.sdk.pagination import ListQuery, ListSpec
from tcf_core.sdk.privacy import DataSubject
from tcf_core.sdk.roles import DATA_PROTECTION_OFFICER
from tcf_core.sdk.testing import fake_request, make_member, make_party, make_user

USER = "t-restricted@example.com"
DPO = "t-dpo@example.com"
READER = "t-reader@example.com"
MEMBERS = ListSpec(doctype="Party Member", fields={"name": "name", "user": "user"})


class TestRestriction(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def setUp(self) -> None:
        frappe.set_user("Administrator")
        make_user(USER, website_user=True)
        make_user(DPO, roles=[DATA_PROTECTION_OFFICER])
        make_user(READER, roles=["System Manager"])
        self.party = make_party("T Restricted Supplier")
        self.member = make_member(USER, self.party)
        self.subject = DataSubject(kind="user", id=USER)
        restriction.clear_cache()

    def tearDown(self) -> None:
        frappe.set_user("Administrator")
        frappe.db.rollback()
        restriction.clear_cache()

    def assertCode(self, code: str, action: object) -> None:  # noqa: N802
        with self.assertRaises(AppError) as caught:
            action()  # type: ignore[operator]
        self.assertEqual(caught.exception.code.code, code)

    def test_sec_priv_004_restricted_records_are_left_out_of_lists(self) -> None:
        privacy.restrict(self.subject, "Accuracy disputed")
        self.assertTrue(privacy.is_restricted("Party Member", self.member))
        frappe.set_user(READER)
        names = frappe.get_list("Party Member", filters={"party": self.party}, pluck="name")
        self.assertNotIn(self.member, names)
        page = MEMBERS.read(ListQuery(), filters=[["party", "=", self.party]])
        self.assertNotIn(self.member, [r["name"] for r in page.items])
        # perm-bypass: the report path of administration screens hides them too.
        page = MEMBERS.read(
            ListQuery(), filters=[["party", "=", self.party]], ignore_permissions=True
        )
        self.assertNotIn(self.member, [r["name"] for r in page.items])
        frappe.set_user(DPO)
        self.assertEqual(restriction.query_conditions(DPO, "Party Member"), "")

    def test_sec_priv_004_restricted_records_are_read_only_but_for_the_dpo(self) -> None:
        privacy.restrict(self.subject, "Objection pending")
        frappe.set_user(READER)  # a System Manager; Administrator holds every role
        doc = frappe.get_doc("Party Member", self.member)
        doc.member_role = "Buyer"
        doc.flags.ignore_permissions = True
        self.assertCode("core.privacy.restricted", doc.save)
        self.assertCode(
            "core.privacy.restricted",
            lambda: frappe.delete_doc("Party Member", self.member, ignore_permissions=True),
        )
        frappe.set_user(DPO)
        doc = frappe.get_doc("Party Member", self.member)
        doc.member_role = "Buyer"
        doc.flags.ignore_permissions = True
        doc.save()

    def test_sec_priv_004_new_records_of_the_person_join_the_restriction(self) -> None:
        name = privacy.restrict(self.subject, "Accuracy disputed")
        other = make_party("T Second Supplier")
        member = make_member(USER, other)
        self.assertTrue(privacy.is_restricted("Party Member", member))
        rows = frappe.get_all("Restricted Record", filters={"parent": name}, pluck="ref_name")
        self.assertIn(member, rows)

    def test_sec_priv_004_the_integration_api_does_not_serve_them(self) -> None:
        privacy.restrict(self.subject, "Accuracy disputed")
        doc = frappe.get_doc("Party Member", self.member)
        with fake_request("/api/ext/v1/members"):
            self.assertFalse(restriction.has_permission(doc, "read", READER))
        with fake_request("/portal/members"):
            self.assertTrue(restriction.has_permission(doc, "read", READER))

    def test_sec_priv_004_no_email_reaches_a_restricted_person_but_the_notice(self) -> None:
        privacy.restrict(self.subject, "Accuracy disputed")

        def queued(*recipients: str) -> object:
            doc = frappe.get_doc(
                {
                    "doctype": "Email Queue",
                    "status": "Not Sent",
                    "recipients": [{"recipient": r} for r in recipients],
                }
            )
            restriction.filter_email(doc)
            return doc

        self.assertEqual(queued(USER).status, "Error")  # type: ignore[attr-defined]
        both = queued(USER, READER)
        self.assertEqual(both.status, "Not Sent")  # type: ignore[attr-defined]
        self.assertEqual([r.recipient for r in both.recipients], [READER])  # type: ignore[attr-defined]
        with privacy.notice():
            self.assertEqual(queued(USER).status, "Not Sent")  # type: ignore[attr-defined]

    def test_sec_priv_004_lifting_needs_the_person_told_first(self) -> None:
        name = privacy.restrict(self.subject, "Accuracy disputed")
        self.assertCode(
            "core.privacy.already_restricted", lambda: privacy.restrict(self.subject, "Again")
        )
        self.assertCode(
            "core.privacy.notice_required",
            lambda: privacy.lift(self.subject, "Accuracy checked", notified_on=None),
        )
        privacy.lift(self.subject, "Accuracy checked", notified_on=now_datetime())
        self.assertIsNone(privacy.restriction_of(self.subject))
        self.assertFalse(privacy.is_restricted("Party Member", self.member))
        self.assertEqual(frappe.db.get_value("Processing Restriction", name, "status"), "Lifted")
        self.assertTrue(frappe.db.exists("Audit Event", {"event": "processing_unrestricted"}))

    def test_sec_priv_004_erasure_overrides_a_restriction(self) -> None:
        name = privacy.restrict(self.subject, "Accuracy disputed")
        privacy.erase(self.subject, "Erasure request")
        self.assertEqual(frappe.db.get_value("Processing Restriction", name, "status"), "Lifted")
        # The restriction is kept as evidence, naming the account's pseudonym.
        user = frappe.db.get_value("Processing Restriction", name, "user")
        self.assertTrue(user.startswith("erased-"))
