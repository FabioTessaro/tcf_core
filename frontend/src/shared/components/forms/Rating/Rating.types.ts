import type { TextOverrides } from "@shared/i18n";
import type { FieldControlProps } from "@shared/composables";

export interface RatingProps extends Omit<FieldControlProps, "variant" | "fluid"> {
  /** 1–5, whole stars (halves with allowHalf, or in read-only averages); null for none. */
  modelValue?: number | null;
  /** Input in half stars: the left half of a star gives a half, arrows step 0.5. */
  allowHalf?: boolean;
  /** The word for each score beside the stars (Poor … Excellent). */
  words?: boolean;
  /** A clear button; clicking the current score again also clears. */
  clearable?: boolean;
  /** Read-only averages: how many reviews ("3.5 out of 5, 24 reviews"). */
  count?: number;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "form…": "…" }. */
  texts?: TextOverrides<"form">;
}
