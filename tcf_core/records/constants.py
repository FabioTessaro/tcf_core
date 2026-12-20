"""Constants of records management (guide 304)."""

from tcf_core.privacy.declarations import Inventory, PersonalField

RETENTION_CLASS = "Retention Class"
LEGAL_HOLD = "Legal Hold"

# The retention class of every file policy that names no other, installed on every site: kept
# until a Records Manager reviews it, so nothing is ever disposed of before real classes exist.
DEFAULT_RETENTION_CLASS = "core-default"
DEFAULT_CLASS = {
    "code": DEFAULT_RETENTION_CLASS,
    "label": "Kept until reviewed",
    "period_unit": "permanent",
    "retention_period": 0,
    "trigger": "creation",
    "disposition": "review",
}

# Codes of retention classes: lowercase letters, digits and hyphens, starting with a letter.
CODE_PATTERN = r"^[a-z][a-z0-9-]*$"

# Legal holds by scope (SEC-REC-004): one record, the records of a doctype (created in a
# period, when given), or every record of a party.
SCOPE_RECORD = "Record"
SCOPE_DOCTYPE = "Doctype"
SCOPE_PARTY = "Party"
ACTIVE = "Active"
RELEASED = "Released"

# Never held: the holds themselves and the audit trail, which records what a hold blocks.
NEVER_HELD = frozenset({LEGAL_HOLD, "Audit Event", "Audit Stream"})

HOLDS_CACHE_KEY = "tcf_core:legal_holds"

# Audited as configuration (SEC-AUD-001): what records keep and what holds them; changing either
# changes what may be disposed of (SEC-REC-003, 004).
CONFIGURATION_DOCTYPES = frozenset({"Retention Class", "Legal Hold"})

# Personal data (SEC-PRIV-001, guide 305).
PERSONAL_DATA = {
    "Legal Hold": Inventory(
        purpose="Records kept unchanged for litigation, investigations or audits",
        legal_basis="legal_obligation",
        fields={
            "hold_owner": PersonalField(category="identification", subject="user"),
            "released_by": PersonalField(category="identification", subject="user"),
            "reason": PersonalField(category="free_text"),
        },
        erasure="retain",
        erasure_reason="A legal hold is evidence of the obligation it records (SEC-REC-004)",
    ),
}
NO_PERSONAL_DATA = frozenset({"Retention Class"})
