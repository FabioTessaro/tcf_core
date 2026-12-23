"""Constants of security incident support (guide 309)."""

from typing import Literal

from tcf_core.privacy.declarations import Inventory, PersonalField
from tcf_core.records.declarations import Retention

SECURITY_INCIDENT = "Security Incident"

CANDIDATE = "Candidate"
OPEN = "Open"
CONTAINED = "Contained"
CLOSED = "Closed"
DISMISSED = "Dismissed"
# An incident in one of these states is still being handled: a detector that finds the same
# thing again adds nothing new.
ACTIVE_STATES = frozenset({CANDIDATE, OPEN, CONTAINED})
ENDED_STATES = frozenset({CLOSED, DISMISSED})

# Incident records, their timeline and evidence are kept ten years after the incident is
# closed, then reviewed (SEC-INC-003). Retention class codes use hyphens (guide 304).
RETENTION_CLASS = "security-incident"
INCIDENT_CLASS = {
    "code": RETENTION_CLASS,
    "label": "Security incidents",
    "description": "Security incidents and their evidence (SEC-INC-003)",
    "period_unit": "years",
    "retention_period": 10,
    "trigger": "closure",
    "disposition": "review",
}

# Who opened the incident: a person, or one of the detectors of SEC-INC-002.
Source = Literal["manual", "audit_chain", "antivirus", "authentication", "anomaly"]

# Reporting milestones from detection (SEC-INC-001): NIS2 Art. 23 (early warning 24 h,
# notification 72 h, final report one month after the notification), CRA Art. 14 for an actively
# exploited vulnerability (early warning 24 h, notification 72 h, final report 14 days after a
# corrective measure is available), GDPR Art. 33 (the supervisory authority within 72 h).
EARLY_WARNING_HOURS = 24
NOTIFICATION_HOURS = 72
FINAL_REPORT_MONTHS = 1
CRA_FINAL_REPORT_DAYS = 14
BREACH_NOTIFICATION_HOURS = 72

# Repeated authentication failures (SEC-INC-002): this many failed logins for one account
# within the window open a candidate.
AUTH_FAILURE_THRESHOLD = 10
AUTH_FAILURE_WINDOW_MINUTES = 15

# Personal data (SEC-PRIV-001, guide 305). Incidents are evidence for the reports the law
# requires: erasure never changes them.
PERSONAL_DATA = {
    SECURITY_INCIDENT: Inventory(
        purpose="Security incidents, their handling and the reports NIS2, CRA and GDPR require",
        legal_basis="legal_obligation",
        fields={
            "affected_data": PersonalField(category="free_text"),
            "description": PersonalField(category="free_text"),
            "evidence": PersonalField(category="free_text"),
            "resolution": PersonalField(category="free_text"),
        },
        erasure="retain",
        erasure_reason="Incident records are evidence of reporting obligations (SEC-INC-003)",
    ),
}
NO_PERSONAL_DATA: frozenset[str] = frozenset()

# Retention (SEC-REC-001, SEC-INC-003): an incident becomes a controlled record once it is
# closed or dismissed; the ten years run from then.
RETENTION = {
    SECURITY_INCIDENT: Retention(
        retention_class=RETENTION_CLASS, declared_at="status", states=ENDED_STATES
    ),
}
