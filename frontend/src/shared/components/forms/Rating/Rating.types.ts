import type { TextOverrides } from "@shared/i18n";
import type { FieldControlProps } from "@shared/composables";

export interface RatingProps extends Omit<FieldControlProps, "variant" | "fluid"> {
  /** Whole stars, 1–5; null for none. Read-only averages may have halves (3.5). */
  modelValue?: number | null;
  /** The word for each score beside the stars (Poor … Excellent). */
  words?: boolean;
  /** A clear button; clicking the current score again also clears. */
  clearable?: boolean;
  /** Read-only averages: how many reviews ("3.5 out of 5, 24 reviews"). */
  count?: number;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "form…": "…" }. */
  texts?: TextOverrides<"form">;
}
