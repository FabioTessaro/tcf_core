"""Constants of the audit trail (guide 302)."""

from typing import Literal

from tcf_core.privacy.declarations import Inventory, PersonalField

# One hash chain for the site. More streams (one per app, per party) are possible later:
# every event names its stream, and each stream has its own head.
MAIN_STREAM = "main"

# Events per object of the audit archive (SEC-AUD-005).
ARCHIVE_BATCH = 5000

# The daily verification's outcome, recorded as security events of the main stream (SEC-AUD-006).
VERIFIED = "chain_verified"
BROKEN = "chain_broken"

Category = Literal["data", "action", "read", "security", "configuration"]
Channel = Literal["portal", "desk", "integration", "job", "system"]

# Fields of an Audit Event covered by its hash, in canonical order (SEC-AUD-004).
HASHED_FIELDS = (
    "event",
    "category",
    "user",
    "impersonated_by",
    "party",
    "channel",
    "ref_doctype",
    "ref_name",
    "reason",
    "changes",
    "data",
    "ip",
    "user_agent",
    "trace_id",
    "timestamp",
    "stream",
    "seq",
    "prev_hash",
)

# Fields left out of the field-level diff of a changed record.
UNDIFFED_FIELDS = frozenset({"modified", "modified_by", "creation", "owner", "idx", "docstatus"})

TIMESTAMP_FORMAT = "%Y-%m-%d %H:%M:%S.%f"

# What the diff shows of a changed secret (a Password field): never its value.
HIDDEN_VALUE = "***"

# Apps whose doctypes core does not audit as data (guide 302): the framework's own records
# (versions, logs, queues) are not business data.
FRAMEWORK_APPS = frozenset({"frappe"})

# Frappe's doctypes that hold business data all the same (SEC-AUD-002): stored files, whose
# events are also the change feed of search (BE-SRCH-011) and the file pipeline (guide 208).
FRAMEWORK_DATA = frozenset({"File"})

# Frappe's access configuration: who may do what (SEC-AUD-001). Users have their own hooks
# (roles, enabling, API keys: `audit/events.py`).
FRAMEWORK_CONFIGURATION = frozenset(
    {"Role", "Custom DocPerm", "User Permission", "Role Profile", "Module Profile"}
)

# Not audited (SEC-AUD-002): the audit trail itself.
AUDIT_EXCLUDED = {
    "Audit Event": "The audit trail itself: its records are immutable and never change",
    "Audit Stream": "The head of each hash chain, moved by every event it records",
}

# Personal data (SEC-PRIV-001, guide 305). The trail is immutable (SEC-AUD-004) and kept for
# its retention period: erasure never changes it.
PERSONAL_DATA = {
    "Audit Event": Inventory(
        purpose="Who did what and when, for security, compliance and investigations",
        legal_basis="legal_obligation",
        fields={
            "user": PersonalField(category="identification", subject="user"),
            "impersonated_by": PersonalField(category="identification", subject="user"),
            "ip": PersonalField(category="online"),
            "user_agent": PersonalField(category="online"),
            "reason": PersonalField(category="free_text"),
            "changes": PersonalField(category="free_text"),
            "data": PersonalField(category="free_text"),
        },
        erasure="retain",
        erasure_reason=(
            "The audit trail is immutable and kept for its retention period (SEC-AUD-004, 005)"
        ),
    ),
}
NO_PERSONAL_DATA = frozenset({"Audit Stream"})
