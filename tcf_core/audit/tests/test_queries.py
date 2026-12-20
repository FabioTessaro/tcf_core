"""The auditors' read API: pages, exports, the last chain check (SEC-AUD-011, SEC-AUD-006)."""

import csv
import io
from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase

from tcf_core.audit import jobs, service
from tcf_core.sdk import audit
from tcf_core.sdk.errors import AppError
from tcf_core.sdk.pagination import ListCondition, ListFilter, ListQuery, ListSort
from tcf_core.sdk.roles import AUDITOR
from tcf_core.sdk.testing import make_user

AUDITOR_USER = "t-auditor@example.com"
PLAIN_USER = "t-plain-reader@example.com"


def by_event(name: str) -> dict[str, ListFilter]:
    return {"event": ListFilter(conditions=[ListCondition(operator="equals", value=name)])}


class TestAuditReads(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def setUp(self) -> None:
        frappe.set_user("Administrator")
        make_user(AUDITOR_USER, roles=[AUDITOR])
        make_user(PLAIN_USER)
        self.first = service.record("t_read_api", category="action", data={"n": 1})
        self.second = service.record("t_read_api", category="action", data={"n": 2})

    def tearDown(self) -> None:
        frappe.set_user("Administrator")

    def test_sec_aud_011_an_auditor_reads_a_filtered_page(self) -> None:
        frappe.set_user(AUDITOR_USER)
        page = audit.events(
            ListQuery(filters=by_event("t_read_api"), sort=[ListSort(field="seq", order="asc")])
        )
        names = [row.name for row in page.items]
        self.assertLess(names.index(self.first), names.index(self.second))
        row = page.items[names.index(self.second)]
        self.assertEqual((row.category, row.user, row.data), ("action", "Administrator", {"n": 2}))

    def test_sec_aud_011_other_users_read_nothing(self) -> None:
        frappe.set_user(PLAIN_USER)
        with self.assertRaises(frappe.PermissionError):
            audit.events(ListQuery(filters=by_event("t_read_api")))

    def test_be_api_035_an_undeclared_filter_is_refused(self) -> None:
        frappe.set_user(AUDITOR_USER)
        with self.assertRaises(AppError):
            audit.events(ListQuery(filters={"hash": ListFilter(values=["x"])}))

    def test_sec_aud_011_an_export_has_every_match_and_is_audited(self) -> None:
        frappe.set_user(AUDITOR_USER)
        text = audit.export_csv(ListQuery(rows=1, filters=by_event("t_read_api")))
        rows = list(csv.DictReader(io.StringIO(text)))
        self.assertGreaterEqual(len(rows), 2)
        self.assertIn(self.second, {row["name"] for row in rows})
        exported = frappe.get_all(
            "Audit Event",
            filters={"event": "audit_exported", "user": AUDITOR_USER},
            fields=["category"],
        )
        self.assertEqual({e.category for e in exported}, {"read"})
        # Committed even when the export is a read request (GET).
        self.assertTrue(frappe.local.flags.commit)
        frappe.local.flags.commit = False

    def test_export_cells_never_run_as_formulas(self) -> None:
        name = service.record("=HYPERLINK(1)", category="action")
        text = audit.export_csv(ListQuery(filters=by_event("=HYPERLINK(1)")))
        row = next(r for r in csv.DictReader(io.StringIO(text)) if r["name"] == name)
        self.assertEqual(row["event"], "'=HYPERLINK(1)")

    def test_sec_aud_006_the_last_verification_is_recorded(self) -> None:
        with patch.object(service, "verify", return_value=None):
            jobs.verify_chains()
        found = audit.last_verification()
        assert found is not None
        self.assertTrue(found.intact)
        with patch.object(service, "verify", return_value=5):
            jobs.verify_chains()
        found = audit.last_verification()
        assert found is not None
        self.assertEqual((found.intact, found.first_bad_seq), (False, 5))
