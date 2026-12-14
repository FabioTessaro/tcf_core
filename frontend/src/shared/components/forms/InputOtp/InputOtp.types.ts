import type { TextOverrides } from "@shared/i18n";
import type { FieldControlProps } from "@shared/composables";

export interface InputOtpProps extends FieldControlProps {
  modelValue?: string;
  /** Characters, 4–8 (default 6). */
  length?: number;
  /** Digits (default, numeric keypad) or letters and digits. */
  mode?: "numeric" | "alphanumeric";
  /** Group the boxes by this many with a separator (default 3 from 6 characters). */
  groupBy?: number;
  /** Custom group sizes in order, e.g. [4, 4] or [3, 2, 3]; wins over groupBy. */
  groups?: number[];
  /** Checking the code: locked, a line runs under the boxes. */
  verifying?: boolean;
  /** Accepted: the boxes turn success. */
  verified?: boolean;
  name?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "form…": "…" }. */
  texts?: TextOverrides<"form">;
}
