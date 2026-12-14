import type { TextOverrides } from "@shared/i18n";
import type { FieldControlProps } from "@shared/composables";

export interface InputTagsProps extends FieldControlProps {
  modelValue?: readonly string[];
  placeholder?: string;
  /** Values offered while typing (a list under the field, also on phones). */
  suggestions?: readonly string[];
  /** Checks one value: an error message for a bad chip, nothing when fine. */
  validate?: (value: string) => string | undefined;
  /** At most this many values. */
  max?: number;
  /** Away from the field, chips past this many collapse to "+n" (desktop 3 lines, phones 2). */
  collapseAfter?: number;
  /** Codes and part numbers: mono face, spellcheck off. */
  mono?: boolean;
  name?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "chip" | "close" | "form" | "loading">;
}
