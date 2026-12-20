"""Constants of the classification scheme (guide 23)."""

from tcf_core.privacy.declarations import Inventory, PersonalField

# Codes of the recommended levels (DOM-CLS-006: code refers to levels by code only).
PUBLIC = "public"
INTERNAL = "internal"
CONFIDENTIAL = "confidential"
CUSTOMER_PROPRIETARY = "customer_proprietary"
EXPORT_CONTROLLED = "export_controlled"

# The recommended initial levels of guide 23: data, adjustable by the deployment. Installed
# when missing, never overwritten.
RECOMMENDED_LEVELS = (
    {"code": PUBLIC, "label": "Public", "rank": 0},
    {"code": INTERNAL, "label": "Internal", "rank": 10},
    {"code": CONFIDENTIAL, "label": "Confidential", "rank": 20},
    {"code": CUSTOMER_PROPRIETARY, "label": "Customer proprietary", "rank": 30},
    # EU dual-use technology: named, dated authorisations (DOM-CLS-003) and every read audited.
    {
        "code": EXPORT_CONTROLLED,
        "label": "Export controlled",
        "rank": 40,
        "restricted_search": 1,
        "requires_authorisation": 1,
        "audit_reads": 1,
    },
)

# Classification data and authorisations are configuration (SEC-AUD-001, guide 302).
CONFIGURATION_DOCTYPES = frozenset({"Classification Level", "Classification Authorisation"})

# Personal data (SEC-PRIV-001, guide 305).
PERSONAL_DATA = {
    "Classification Authorisation": Inventory(
        purpose="Who may see records of a classification level, granted by whom and why",
        legal_basis="legal_obligation",
        fields={
            "user": PersonalField(category="identification", subject="user"),
            "granted_by": PersonalField(category="identification", subject="user"),
            "reason": PersonalField(category="free_text"),
        },
        erasure="retain",
        erasure_reason=(
            "Evidence of who could read classified records, kept with the audit trail "
            "(DOM-CLS-003, SEC-MOD-004)"
        ),
    ),
}
NO_PERSONAL_DATA = frozenset({"Classification Level"})
