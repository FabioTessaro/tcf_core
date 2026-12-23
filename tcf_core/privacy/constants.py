"""Constants of data-subject request support (guide 305)."""

from tcf_core.privacy.declarations import Inventory, PersonalField
from tcf_core.records.declarations import Retention

PROCESSING_RESTRICTION = "Processing Restriction"
RESTRICTED_RECORD = "Restricted Record"
ACTIVE = "Active"
LIFTED = "Lifted"

# Records of data-subject requests, and the restrictions they start, are kept three years after
# the request is closed, then reviewed (GDPR Art. 5(2) accountability).
REQUEST_CLASS_CODE = "data-subject-request"
REQUEST_CLASS = {
    "code": REQUEST_CLASS_CODE,
    "label": "Data-subject requests",
    "description": "Data-subject requests and restrictions of processing (SEC-PRIV-004)",
    "period_unit": "years",
    "retention_period": 3,
    "trigger": "closure",
    "disposition": "review",
}

# Cached: the records under an active restriction, by doctype, and the restricted subjects.
RESTRICTED_CACHE_KEY = "tcf_core:privacy:restricted"

# Never restricted: the restrictions themselves and the audit trail.
NEVER_RESTRICTED = frozenset({PROCESSING_RESTRICTION, "Audit Event", "Audit Stream"})

# Erased accounts are renamed to `erased-<hash>@<ERASED_DOMAIN>.<site>` (ADR 0009).
ERASED_PREFIX = "erased-"
ERASED_DOMAIN = "erased"

# Audit trail tables never rewritten when an erased account is renamed (SEC-AUD-004).
AUDIT_TABLES = ("tabAudit Event", "tabAudit Stream")

# The data-subject request export: readable for access requests, JSON for portability.
EXPORT_FORMATS = ("pdf", "json")

# Personal data (SEC-PRIV-001, guide 305).
PERSONAL_DATA = {
    PROCESSING_RESTRICTION: Inventory(
        purpose="Restrictions of processing people asked for (GDPR Art. 18)",
        legal_basis="legal_obligation",
        fields={
            "user": PersonalField(category="identification", subject="user"),
            "party": PersonalField(category="identification", subject="party"),
            "started_by": PersonalField(category="identification", subject="user"),
            "lifted_by": PersonalField(category="identification", subject="user"),
            "reason": PersonalField(category="free_text"),
            "lift_reason": PersonalField(category="free_text"),
        },
        erasure="retain",
        erasure_reason=(
            "Evidence that the request was handled (GDPR Art. 5(2)); an erased account's id "
            "is replaced by its pseudonym"
        ),
    ),
}
NO_PERSONAL_DATA = frozenset({RESTRICTED_RECORD})

# Retention (SEC-REC-001).
RETENTION = {
    PROCESSING_RESTRICTION: Retention(retention_class=REQUEST_CLASS_CODE, declared_at="creation"),
}
