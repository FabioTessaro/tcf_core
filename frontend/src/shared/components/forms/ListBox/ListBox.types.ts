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
}
