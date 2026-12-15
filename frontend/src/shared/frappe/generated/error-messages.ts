// GENERATED — do not edit; source: tcf_core/account/errors.py, tcf_core/audit/errors.py, tcf_core/auth/errors.py, tcf_core/launcher/errors.py, tcf_core/sdk/errors.py; generator: tcf_core.sdk.errors_export

import type { Messages } from "@shared/i18n";

/** The `errors.*` messages per language, keyed by error code (FE-I18N-006). */
export const errorMessages: Record<string, Messages> = {
  en: {
    errors: {
      core: {
        _generic: "Something went wrong. Try again later.",
        account: {
          _generic: "Your account could not be updated. Try again.",
          language_unavailable: "This language is not available.",
        },
        audit: {
          immutable: "Audit events cannot be changed or deleted.",
        },
        auth: {
          _generic: "Signing in did not work. Try again.",
          account_locked: "Too many failed attempts. Try again in {minutes} minutes.",
          invalid_credentials: "Email or password is incorrect.",
          password_expired: "Your password has expired. We sent you an email to choose a new one.",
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
        launcher: {
          _generic: "The apps could not be loaded. Try again.",
          app_unavailable: "This app is not available.",
        },
        not_found: "This record does not exist or you cannot see it.",
        rate_limited: "Too many requests. Try again in {retry_after} seconds.",
        session_expired: "Your session has expired. Sign in again.",
        validation_failed: "Some values are not valid.",
      },
    },
  },
};
