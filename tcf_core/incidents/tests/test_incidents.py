"""Security incidents: the record, its milestones, the detectors, the breach task (guide 309)."""

from datetime import datetime
from typing import Any
from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase
from frappe.utils import get_datetime

from tcf_core.audit import jobs
from tcf_core.audit import service as audit
from tcf_core.incidents import service
from tcf_core.incidents.constants import AUTH_FAILURE_THRESHOLD
from tcf_core.sdk.roles import DATA_PROTECTION_OFFICER
from tcf_core.sdk.testing import captured_log, make_security_incident, make_user

DETECTED = "2026-03-01 10:00:00"


def incident(name: str) -> Any:
    return frappe.get_doc("Security Incident", name)


def failed_login(username: str) -> None:
    doc = frappe.get_doc(
        {
            "doctype": "Activity Log",
            "operation": "Login",
            "status": "Failed",
            "user": username,
            "subject": "Invalid login credentials",
        }
    )
    # perm-bypass: Frappe writes the authentication log as the system too.
    doc.insert(ignore_permissions=True, ignore_links=True)


class TestSecurityIncident(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def setUp(self) -> None:
        frappe.set_user("Administrator")

    def test_sec_inc_001_nis2_milestones_follow_detection(self) -> None:
        doc = incident(make_security_incident(detected_at=DETECTED))
        self.assertEqual(get_datetime(doc.early_warning_due), datetime(2026, 3, 2, 10))
        self.assertEqual(get_datetime(doc.notification_due), datetime(2026, 3, 4, 10))
        self.assertEqual(get_datetime(doc.final_report_due), datetime(2026, 4, 4, 10))
        doc.notification_sent_on = "2026-03-03 09:00:00"
        doc.save()
        self.assertEqual(get_datetime(doc.final_report_due), datetime(2026, 4, 3, 9))
        self.assertIsNone(doc.cra_notification_due)

    def test_sec_inc_001_cra_milestones_for_an_exploited_vulnerability(self) -> None:
        doc = incident(
            make_security_incident(detected_at=DETECTED, actively_exploited_vulnerability=1)
        )
        self.assertEqual(get_datetime(doc.cra_early_warning_due), datetime(2026, 3, 2, 10))
        self.assertEqual(get_datetime(doc.cra_notification_due), datetime(2026, 3, 4, 10))
        self.assertIsNone(doc.cra_final_report_due)
        doc.corrective_measure_on = "2026-03-10 12:00:00"
        doc.save()
        self.assertEqual(get_datetime(doc.cra_final_report_due), datetime(2026, 3, 24, 12))

    def test_closing_records_when(self) -> None:
        doc = incident(make_security_incident())
        self.assertIsNone(doc.closed_on)
        doc.status = "Closed"
        doc.save()
        self.assertIsNotNone(doc.closed_on)

    def test_sec_inc_003_no_role_may_delete_an_incident(self) -> None:
        meta = frappe.get_meta("Security Incident")
        self.assertFalse(any(p.delete for p in meta.permissions))

    def test_sec_inc_004_a_breach_gives_each_privacy_officer_a_task(self) -> None:
        officer = make_user("t-dpo@example.com", roles=[DATA_PROTECTION_OFFICER])
        name = make_security_incident(detected_at=DETECTED)
        self.assertFalse(frappe.db.exists("ToDo", {"reference_name": name}))
        doc = incident(name)
        doc.personal_data_involved = 1
        doc.save()
        self.assertEqual(get_datetime(doc.breach_notification_due), datetime(2026, 3, 4, 10))
        tasks = frappe.get_all(
            "ToDo",
            filters={"reference_type": "Security Incident", "reference_name": name},
            fields=["allocated_to", "date", "priority"],
        )
        mine = [t for t in tasks if t.allocated_to == officer]
        self.assertEqual(len(mine), 1)
        self.assertEqual((str(mine[0].date), mine[0].priority), ("2026-03-04", "High"))
        doc.reload()
        doc.save()  # saved again: no second task
        self.assertEqual(
            frappe.db.count("ToDo", {"reference_name": name, "allocated_to": officer}), 1
        )

    def test_sec_inc_004_a_breach_without_privacy_officer_is_logged(self) -> None:
        with (
            patch.object(service, "privacy_officers", return_value=[]),
            captured_log("tcf_core.incidents") as lines,
        ):
            make_security_incident(personal_data_involved=1)
        self.assertIn(
            ("breach_without_privacy_officer", "ERROR"), [(x["event"], x["level"]) for x in lines]
        )


class TestDetectors(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def setUp(self) -> None:
        frappe.set_user("Administrator")

    def test_sec_inc_002_a_candidate_is_opened_once_while_handled(self) -> None:
        first = service.raise_candidate("anomaly", "t:once", "T")
        self.assertEqual(service.raise_candidate("anomaly", "t:once", "T"), first)
        doc = incident(first)
        self.assertEqual((doc.status, doc.source), ("Candidate", "anomaly"))
        doc.status = "Dismissed"
        doc.save()
        self.assertNotEqual(service.raise_candidate("anomaly", "t:once", "T"), first)

    def test_sec_inc_002_repeated_failed_logins_open_a_candidate(self) -> None:
        username = "t-attacked@example.com"
        for _ in range(AUTH_FAILURE_THRESHOLD - 1):
            failed_login(username)
        key = f"authentication:{username}"
        self.assertFalse(frappe.db.exists("Security Incident", {"detector_key": key}))
        failed_login(username)
        self.assertTrue(frappe.db.exists("Security Incident", {"detector_key": key}))

    def test_sec_inc_002_a_broken_chain_opens_a_candidate(self) -> None:
        with patch.object(audit, "verify", return_value=7):
            jobs.verify_chains()
        self.assertTrue(
            frappe.db.exists(
                "Security Incident",
                {"detector_key": "audit_chain:main", "source": "audit_chain", "severity": "High"},
            )
        )
