// GENERATED — do not edit; source: tcf_core/account/errors.py, tcf_core/audit/errors.py, tcf_core/auth/errors.py, tcf_core/classification/errors.py, tcf_core/files/errors.py, tcf_core/integration/errors.py, tcf_core/launcher/errors.py, tcf_core/party/errors.py, tcf_core/privacy/errors.py, tcf_core/records/errors.py, tcf_core/sdk/errors.py; generator: tcf_core.sdk.errors_export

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
  | "core.files.checksum_mismatch"
  | "core.files.class_not_allowed"
  | "core.files.class_unknown"
  | "core.files.immutable"
  | "core.files.infected"
  | "core.files.large_file"
  | "core.files.not_direct"
  | "core.files.not_scannable"
  | "core.files.policy_loosened"
  | "core.files.policy_unknown"
  | "core.files.privacy_fixed"
  | "core.files.scan_pending"
  | "core.files.store_not_configured"
  | "core.files.too_large"
  | "core.files.transfer_incomplete"
  | "core.files.transfer_not_found"
  | "core.files.type_not_allowed"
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
  | "core.privacy.already_restricted"
  | "core.privacy.last_system_manager"
  | "core.privacy.not_restricted"
  | "core.privacy.notice_required"
  | "core.privacy.restricted"
  | "core.privacy.standard_account"
  | "core.privacy.subject_not_found"
  | "core.rate_limited"
  | "core.records.code_invalid"
  | "core.records.declared_record"
  | "core.records.hold_active"
  | "core.records.hold_period_invalid"
  | "core.records.hold_released"
  | "core.records.hold_scope_incomplete"
  | "core.records.legal_hold"
  | "core.records.period_required"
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
  "core.files.checksum_mismatch": Record<string, never>;
  "core.files.class_not_allowed": { level: string; storage_class: string };
  "core.files.class_unknown": { storage_class: string };
  "core.files.immutable": Record<string, never>;
  "core.files.infected": Record<string, never>;
  "core.files.large_file": Record<string, never>;
  "core.files.not_direct": Record<string, never>;
  "core.files.not_scannable": Record<string, never>;
  "core.files.policy_loosened": { policy: string };
  "core.files.policy_unknown": { policy: string };
  "core.files.privacy_fixed": Record<string, never>;
  "core.files.scan_pending": Record<string, never>;
  "core.files.store_not_configured": Record<string, never>;
  "core.files.too_large": { limit: string };
  "core.files.transfer_incomplete": Record<string, never>;
  "core.files.transfer_not_found": Record<string, never>;
  "core.files.type_not_allowed": { content_type: string };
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
  "core.privacy.already_restricted": Record<string, never>;
  "core.privacy.last_system_manager": Record<string, never>;
  "core.privacy.not_restricted": Record<string, never>;
  "core.privacy.notice_required": Record<string, never>;
  "core.privacy.restricted": Record<string, never>;
  "core.privacy.standard_account": Record<string, never>;
  "core.privacy.subject_not_found": Record<string, never>;
  "core.rate_limited": { retry_after: number };
  "core.records.code_invalid": Record<string, never>;
  "core.records.declared_record": Record<string, never>;
  "core.records.hold_active": Record<string, never>;
  "core.records.hold_period_invalid": Record<string, never>;
  "core.records.hold_released": Record<string, never>;
  "core.records.hold_scope_incomplete": Record<string, never>;
  "core.records.legal_hold": Record<string, never>;
  "core.records.period_required": Record<string, never>;
  "core.session_expired": Record<string, never>;
  "core.validation_failed": Record<string, never>;
}
