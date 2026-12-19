// GENERATED — do not edit; source: tcf_core/account/errors.py, tcf_core/audit/errors.py, tcf_core/auth/errors.py, tcf_core/classification/errors.py, tcf_core/integration/errors.py, tcf_core/launcher/errors.py, tcf_core/party/errors.py, tcf_core/sdk/errors.py; generator: tcf_core.sdk.errors_export

/** Every error code of this app's catalog (guide 30). */
export type ErrorCode =
  | "core.account.language_unavailable"
  | "core.account.preference_invalid"
  | "core.audit.immutable"
  | "core.auth.account_locked"
  | "core.auth.invalid_credentials"
  | "core.auth.password_expired"
  | "core.auth.password_too_weak"
  | "core.auth.reset_link_invalid"
  | "core.classification.authorisation_duplicate"
  | "core.classification.authorisation_not_needed"
  | "core.classification.below_default"
  | "core.classification.code_immutable"
  | "core.classification.code_invalid"
  | "core.classification.not_authorised"
  | "core.classification.validity_invalid"
  | "core.conflict"
  | "core.field.invalid_choice"
  | "core.field.invalid_format"
  | "core.field.required"
  | "core.field.too_large"
  | "core.field.too_long"
  | "core.field.too_short"
  | "core.field.too_small"
  | "core.forbidden"
  | "core.integration.idempotency_key_invalid"
  | "core.integration.idempotency_key_reused"
  | "core.integration.scope_invalid"
  | "core.integration.scope_missing"
  | "core.integration.service_user_not_external"
  | "core.integration.service_user_party"
  | "core.internal"
  | "core.launcher.app_unavailable"
  | "core.not_found"
  | "core.party.code_immutable"
  | "core.party.code_invalid"
  | "core.party.identifier_invalid"
  | "core.party.member_desk_access"
  | "core.party.member_duplicate"
  | "core.party.member_not_external"
  | "core.party.parent_cycle"
  | "core.party.pattern_invalid"
  | "core.party.type_inactive"
  | "core.party.validity_invalid"
  | "core.rate_limited"
  | "core.session_expired"
  | "core.validation_failed";

/** The params of each code. */
export interface ErrorParams {
  "core.account.language_unavailable": Record<string, never>;
  "core.account.preference_invalid": Record<string, never>;
  "core.audit.immutable": Record<string, never>;
  "core.auth.account_locked": { minutes: number };
  "core.auth.invalid_credentials": Record<string, never>;
  "core.auth.password_expired": Record<string, never>;
  "core.auth.password_too_weak": { hint: string };
  "core.auth.reset_link_invalid": Record<string, never>;
  "core.classification.authorisation_duplicate": Record<string, never>;
  "core.classification.authorisation_not_needed": { level: string };
  "core.classification.below_default": { level: string; minimum: string };
  "core.classification.code_immutable": Record<string, never>;
  "core.classification.code_invalid": Record<string, never>;
  "core.classification.not_authorised": { level: string };
  "core.classification.validity_invalid": Record<string, never>;
  "core.conflict": Record<string, never>;
  "core.field.invalid_choice": Record<string, never>;
  "core.field.invalid_format": Record<string, never>;
  "core.field.required": Record<string, never>;
  "core.field.too_large": { limit: number };
  "core.field.too_long": { limit: number };
  "core.field.too_short": { limit: number };
  "core.field.too_small": { limit: number };
  "core.forbidden": Record<string, never>;
  "core.integration.idempotency_key_invalid": Record<string, never>;
  "core.integration.idempotency_key_reused": Record<string, never>;
  "core.integration.scope_invalid": { scope: string };
  "core.integration.scope_missing": { scope: string };
  "core.integration.service_user_not_external": Record<string, never>;
  "core.integration.service_user_party": Record<string, never>;
  "core.internal": Record<string, never>;
  "core.launcher.app_unavailable": Record<string, never>;
  "core.not_found": Record<string, never>;
  "core.party.code_immutable": Record<string, never>;
  "core.party.code_invalid": Record<string, never>;
  "core.party.identifier_invalid": { identifier_type: string; value: string };
  "core.party.member_desk_access": Record<string, never>;
  "core.party.member_duplicate": Record<string, never>;
  "core.party.member_not_external": Record<string, never>;
  "core.party.parent_cycle": Record<string, never>;
  "core.party.pattern_invalid": Record<string, never>;
  "core.party.type_inactive": { party_type: string };
  "core.party.validity_invalid": Record<string, never>;
  "core.rate_limited": { retry_after: number };
  "core.session_expired": Record<string, never>;
  "core.validation_failed": Record<string, never>;
}
