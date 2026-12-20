"""Constants of the integration API (guide 204)."""

from tcf_core.privacy.declarations import Inventory, PersonalField

# Integration clients are configuration (SEC-AUD-001, guide 302).
CONFIGURATION_DOCTYPES = frozenset({"Integration Client"})

# Not audited (SEC-AUD-002): a replay cache of results the audited change already recorded.
AUDIT_EXCLUDED = {
    "Integration Idempotency Key": "A 24-hour replay cache of integration results; the change "
    "each result reports is audited itself",
}

# Public URLs of the integration API (BE-API-010): /api/ext/v<N>/<app>/<resource>, and each
# version's OpenAPI document (BE-API-014).
EXT_PREFIX = "/api/ext/"
DISPATCH_METHOD = "tcf_core.integration.router.dispatch"
OPENAPI_RESOURCE = "openapi.json"

# Writes repeated with the same Idempotency-Key within this window return the first result
# (BE-API-013).
IDEMPOTENCY_HEADER = "Idempotency-Key"
IDEMPOTENCY_WINDOW_HOURS = 24
IDEMPOTENCY_KEY_MAX_LENGTH = 200

# A client's API key use is audited once per resource in this window (SEC-AUD-001), not on
# every call: the calls' changes are audited themselves.
KEY_USE_WINDOW_SECONDS = 60 * 60

DEFAULT_RATE_LIMIT = 300

# Personal data (SEC-PRIV-001, guide 305). Service accounts are not people.
PERSONAL_DATA = {
    "Integration Idempotency Key": Inventory(
        purpose="Replaying an integration write retried within a day (BE-API-013)",
        legal_basis="contract",
        fields={"response": PersonalField(category="free_text")},
        erasure="delete",
    ),
}
NO_PERSONAL_DATA = frozenset({"Integration Client", "Integration Client Scope"})
