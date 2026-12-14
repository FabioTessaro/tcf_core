// GENERATED — do not edit; source: tcf_core/audit/errors.py, tcf_core/sdk/errors.py; generator: tcf_core.sdk.errors_export

import type { Messages } from "@shared/i18n";

/** The `errors.*` messages per language, keyed by error code (FE-I18N-006). */
export const errorMessages: Record<string, Messages> = {
  en: {
    errors: {
      core: {
        _generic: "Something went wrong. Try again later.",
        audit: {
          immutable: "Audit events cannot be changed or deleted.",
        },
        conflict: "Someone else changed this record. Reload it and try again.",
        field: {
          _generic: "This value is not valid.",
          invalid_choice: "Choose one of the options.",
          invalid_format: "This value is not valid.",
          required: "This field is required.",
          too_large: "Use a value of at most {limit}.",
          too_long: "Use at most {limit} characters.",
          too_short: "Use at least {limit} characters.",
          too_small: "Use a value of at least {limit}.",
        },
        forbidden: "You are not allowed to do this.",
        internal: "Something went wrong. Try again later.",
        not_found: "This record does not exist or you cannot see it.",
        rate_limited: "Too many requests. Try again in {retry_after} seconds.",
        session_expired: "Your session has expired. Sign in again.",
        validation_failed: "Some values are not valid.",
      },
    },
  },
};
