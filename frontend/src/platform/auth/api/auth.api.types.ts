// GENERATED — do not edit; source: tcf_core/auth/schemas.py; generator: tcf_core.sdk.schemas_export

/** Sign in with email and password. */
export interface LoginIn {
  email: string;
  password: string;
}

/** Ask for a password reset link. */
export interface PasswordResetIn {
  email: string;
}
