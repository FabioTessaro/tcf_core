import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";
import type { FieldControlProps } from "@shared/composables";

export interface InputMaskProps extends FieldControlProps {
  /** Stored value: the slot characters only, or with the fixed ones (keepLiterals). */
  modelValue?: string;
  /**
   * The pattern: 9 a digit, a a letter, A an upper-cased letter, * a letter
   * or digit, # an upper-cased one; anything else is typed for the user.
   * "TCF-AAA-9999", "99/99/9999", "+39 999 999 9999".
   */
  mask: string;
  /** At rest, an example of the format ("TCF-XXX-0000"). */
  placeholder?: string;
  /** Store the fixed characters too (part numbers keep them). */
  keepLiterals?: boolean;
  /** A check when every slot is filled. */
  showComplete?: boolean;
  icon?: IconName;
  chars?: number;
  name?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "form…": "…" }. */
  texts?: TextOverrides<"form" | "loading">;
}
