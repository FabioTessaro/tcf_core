// GENERATED — do not edit; source: tcf_core/account/schemas.py; generator: tcf_core.sdk.schemas_export

/** One account in the access review report (SEC-BASE-010). */
export interface AccessReviewRow {
  user: string;
  full_name?: null | string;
  user_type: string;
  enabled: boolean;
  roles: string[];
  parties: string[];
  service_account: boolean;
  last_login?: null | string;
  last_active?: null | string;
}

/** Core's part of the boot data: the signed-in user's preferences (CT-BOOT-001), and the */
export interface AccountBoot {
  preferences: Record<string, unknown>;
  site: string;
}

/** Choose the language of your account. */
export interface LanguageIn {
  code: string;
}

/** Preferences to store on your account; a null value removes one (FE-SDK-004). */
export interface PreferencesIn {
  values: Record<string, unknown>;
}
