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
  clearable?: boolean;
  icon?: IconName;
  name?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "form" | "loading">;
}
