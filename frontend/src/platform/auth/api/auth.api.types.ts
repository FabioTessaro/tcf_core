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

/** A reset key, from the link in the email. */
export interface ResetKeyIn {
  key: string;
}

/** The account a valid reset key belongs to, for the browser's password manager. */
export interface ResetKeyOut {
  email: string;
}

/** Choose a new password with a reset key. */
export interface SetPasswordIn {
  key: string;
  password: string;
}
