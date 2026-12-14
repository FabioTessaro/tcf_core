import type { TextOverrides } from "@shared/i18n";
import type { FieldControlProps } from "@shared/composables";

import type { OptionValue, SelectOption } from "../OptionList";

export interface ListBoxProps extends Omit<FieldControlProps, "size" | "fluid"> {
  modelValue?: OptionValue | readonly OptionValue[] | null;
  options: readonly SelectOption[];
  multiple?: boolean;
  /** Multiple: a check box per row (default), or the highlight only with a count on top. */
  checkboxes?: boolean;
  /** A filter on top. */
  filter?: boolean;
  /** Two-line rows (44; 56 on phones). */
  rich?: boolean;
  /** Rows shown before it scrolls (5–8; 5 on phones). */
  rows?: number;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "form…": "…" }. */
  texts?: TextOverrides<"form">;
}
