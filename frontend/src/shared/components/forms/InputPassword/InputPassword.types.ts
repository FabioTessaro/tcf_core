import type { FieldControlProps } from "@shared/composables";

/** A rule a new password must meet, ticked live (05.09). */
export interface PasswordRule {
  label: string;
  test: (value: string) => boolean;
}

export interface InputPasswordProps extends FieldControlProps {
  modelValue?: string;
  /** current-password on sign-in (default), new-password on create (with rules or meter). */
  autocomplete?: "current-password" | "new-password";
  /** Creating a password: the rules, shown before typing and ticked live. */
  rules?: readonly PasswordRule[];
  /** Creating a password: the 4-segment strength meter. */
  meter?: boolean;
  /** A confirmation field: the password it must match. */
  matches?: string;
  placeholder?: string;
  name?: string;
}

export type PasswordStrength = "weak" | "fair" | "good" | "strong";
