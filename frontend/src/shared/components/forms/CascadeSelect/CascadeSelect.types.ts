import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";
import type { FieldControlProps } from "@shared/composables";

import type { OptionValue } from "../OptionList";

/** A level of the hierarchy: a parent with children, or a leaf that can be chosen. */
export interface CascadeOption {
  value: OptionValue;
  label: string;
  icon?: IconName;
  disabled?: boolean;
  children?: readonly CascadeOption[];
}

export interface CascadeSelectProps extends FieldControlProps {
  /** The chosen leaf. */
  modelValue?: OptionValue | null;
  /** Up to 4 levels; deeper or larger trees: a tree select with search. */
  options: readonly CascadeOption[];
  placeholder?: string;
  /**
   * Deeper levels on desktop: slide (default) keeps three columns at most and
   * slides the earlier ones out to the left; extend adds columns, widening the
   * menu. Either way the earlier levels slide out once no more columns fit
   * on the screen. Slide opens levels on a click (or →); extend also on
   * hover, while the columns stay put.
   */
  overflow?: "slide" | "extend";
  clearable?: boolean;
  icon?: IconName;
  name?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "form" | "loading">;
}
