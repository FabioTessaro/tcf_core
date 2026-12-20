"""Constants of the party model (guide 21)."""

from tcf_core.privacy.declarations import Inventory, PersonalField

# Configuration, not business data (SEC-AUD-001, guide 302): memberships and the catalogues.
# Parties themselves are business data (SEC-AUD-002).
CONFIGURATION_DOCTYPES = frozenset({"Party Member", "Party Type", "Identifier Type"})

# Personal data (SEC-PRIV-001, guide 305). A Party that is a person is itself a data subject.
PERSONAL_DATA = {
    "Party": Inventory(
        purpose="The organisations and people the company deals with, in every app",
        legal_basis="contract",
        subject="party",
        fields={"party_name": PersonalField(category="identification")},
        erasure="anonymise",
        erasure_reason=(
            "Business records, memberships and the audit trail link to the party; the record "
            "stays without the person's name and identifiers"
        ),
    ),
    "Party Identifier": Inventory(
        purpose="Tax, registration and other identifiers of a party",
        legal_basis="legal_obligation",
        fields={"value": PersonalField(category="identification")},
    ),
    "Party Member": Inventory(
        purpose="Which users act for which party in the portal, and as what",
        legal_basis="contract",
        fields={
            "user": PersonalField(category="identification", subject="user"),
            "member_role": PersonalField(category="employment"),
        },
        erasure="delete",
    ),
}
NO_PERSONAL_DATA = frozenset({"Party Type", "Identifier Type", "Party Role"})
