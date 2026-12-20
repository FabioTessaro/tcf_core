"""Security incident support (guide 309): incident candidates from the detectors, the
reporting milestones, and the GDPR breach task.

The detectors (SEC-INC-002) call `raise_candidate` in their own transaction: the audit chain
verification, the antivirus and the authentication log. Triage happens in the governance
app's Security Manager screen (SYS-APP-010); core only records.
"""

from __future__ import annotations

from datetime import datetime
from typing import Any

import frappe
from frappe.model.document import Document
from frappe.utils import add_to_date, get_datetime, getdate, now_datetime

from tcf_core.incidents.constants import (
    ACTIVE_STATES,
    AUTH_FAILURE_THRESHOLD,
    AUTH_FAILURE_WINDOW_MINUTES,
    BREACH_NOTIFICATION_HOURS,
    CANDIDATE,
    CRA_FINAL_REPORT_DAYS,
    EARLY_WARNING_HOURS,
    FINAL_REPORT_MONTHS,
    NOTIFICATION_HOURS,
    SECURITY_INCIDENT,
    Source,
)
from tcf_core.sdk.logging import get_logger
from tcf_core.sdk.roles import DATA_PROTECTION_OFFICER

_log = get_logger("tcf_core.incidents")


def raise_candidate(
    source: Source,
    key: str,
    title: str,
    *,
    evidence: dict[str, Any] | None = None,
    severity: str = "Unassessed",
) -> str:
    """Open an incident candidate for triage (SEC-INC-002) and return its name.

    KEY names what was found (`audit_chain:main`); while an incident with the same key is
    still being handled, it is returned and no new one is opened."""
    # perm-bypass: detectors run as whoever triggered them; the candidate is the system's.
    existing = frappe.get_all(
        SECURITY_INCIDENT,
        filters={"detector_key": key, "status": ["in", sorted(ACTIVE_STATES)]},
        pluck="name",
        limit=1,
    )
    if existing:
        return str(existing[0])
    doc = frappe.get_doc(
        {
            "doctype": SECURITY_INCIDENT,
            "title": title[:140],
            "status": CANDIDATE,
            "severity": severity,
            "source": source,
            "detector_key": key,
            "detected_at": now_datetime(),
            "evidence": frappe.as_json(evidence or {}),
        }
    )
    # perm-bypass: the platform records what its detectors find, for every user.
    doc.insert(ignore_permissions=True)
    _log.warning("security_incident_candidate", incident=doc.name, source=source, key=key)
    return str(doc.name)


def set_milestones(doc: Document) -> None:
    """The reporting deadlines of DOC from its detection (SEC-INC-001)."""
    detected = get_datetime(doc.detected_at)
    doc.early_warning_due = _hours(detected, EARLY_WARNING_HOURS)
    doc.notification_due = _hours(detected, NOTIFICATION_HOURS)
    # NIS2: one month after the incident notification, once it is sent.
    sent = get_datetime(doc.notification_sent_on) if doc.notification_sent_on else None
    doc.final_report_due = add_to_date(sent or doc.notification_due, months=FINAL_REPORT_MONTHS)
    if doc.actively_exploited_vulnerability:
        doc.cra_early_warning_due = _hours(detected, EARLY_WARNING_HOURS)
        doc.cra_notification_due = _hours(detected, NOTIFICATION_HOURS)
        doc.cra_final_report_due = (
            add_to_date(get_datetime(doc.corrective_measure_on), days=CRA_FINAL_REPORT_DAYS)
            if doc.corrective_measure_on
            else None
        )
    else:
        doc.cra_early_warning_due = doc.cra_notification_due = doc.cra_final_report_due = None
    doc.breach_notification_due = (
        _hours(detected, BREACH_NOTIFICATION_HOURS) if doc.personal_data_involved else None
    )


def _hours(start: datetime, hours: int) -> datetime:
    result: datetime = add_to_date(start, hours=hours)
    return result


def create_breach_tasks(doc: Document) -> list[str]:
    """A personal-data breach (SEC-INC-004): one task per Data Protection Officer to notify the
    supervisory authority within 72 hours (GDPR Art. 33). Created once per incident; the tasks'
    names. Without a Data Protection Officer the gap is logged at ERROR."""
    if not doc.personal_data_involved or doc.breach_tasks_created:
        return []
    officers = privacy_officers()
    if not officers:
        _log.error("breach_without_privacy_officer", incident=doc.name)
    due = getdate(doc.breach_notification_due)
    tasks = []
    for user in officers:
        todo = frappe.get_doc(
            {
                "doctype": "ToDo",
                "allocated_to": user,
                "priority": "High",
                "date": due,
                "reference_type": SECURITY_INCIDENT,
                "reference_name": doc.name,
                "description": frappe._(
                    "Personal-data breach in security incident {0}: notify the supervisory "
                    "authority by {1} (GDPR Art. 33)."
                ).format(doc.name, doc.breach_notification_due),
            }
        )
        # perm-bypass: the platform assigns the task, whoever flagged the breach.
        todo.insert(ignore_permissions=True)
        tasks.append(str(todo.name))
    doc.db_set("breach_tasks_created", 1, update_modified=False)
    _log.warning("personal_data_breach_flagged", incident=doc.name, tasks=len(tasks))
    return tasks


def privacy_officers() -> list[str]:
    """The enabled users holding the Data Protection Officer role, by id."""
    # perm-bypass: who must be told does not depend on who flagged the breach.
    holders = frappe.get_all(
        "Has Role",
        filters={"role": DATA_PROTECTION_OFFICER, "parenttype": "User"},
        pluck="parent",
    )
    if not holders:
        return []
    # perm-bypass: as above.
    return sorted(
        frappe.get_all("User", filters={"name": ["in", holders], "enabled": 1}, pluck="name")
    )


def check_authentication_failures(username: str) -> str | None:
    """Repeated authentication failures (SEC-INC-002): a candidate once USERNAME has failed
    AUTH_FAILURE_THRESHOLD times within AUTH_FAILURE_WINDOW_MINUTES; its name, else None."""
    since = add_to_date(now_datetime(), minutes=-AUTH_FAILURE_WINDOW_MINUTES)
    # perm-bypass: the detector counts every failed login, whoever runs it.
    failures = frappe.db.count(
        "Activity Log",
        {
            "operation": "Login",
            "status": "Failed",
            "user": username,
            "creation": [">=", since],
        },
    )
    if failures < AUTH_FAILURE_THRESHOLD:
        return None
    return raise_candidate(
        "authentication",
        f"authentication:{username}",
        frappe._("Repeated failed logins"),
        evidence={
            "username": username,
            "failures": failures,
            "window_minutes": AUTH_FAILURE_WINDOW_MINUTES,
        },
    )
