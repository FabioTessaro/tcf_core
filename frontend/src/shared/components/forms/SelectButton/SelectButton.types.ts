import type { IconName } from "@/icon-names";
import type { FieldControlProps } from "@shared/composables";

import type { OptionValue } from "../OptionList";

export interface SelectButtonOption {
  value: OptionValue;
  /** One word; with iconOnly, the option's name (aria-label and tooltip). */
  label: string;
  icon?: IconName;
  disabled?: boolean;
}

/** Default: accent-subtle and accent; contrast: ink fill (dense toolbars); subtle: accent text and underline (secondary filters). */
export type SelectButtonStyle = "default" | "contrast" | "subtle";

export interface SelectButtonProps extends Omit<FieldControlProps, "variant" | "readonly"> {
  /** Single: one value, always one; multiple: a list, may be empty. */
  modelValue?: OptionValue | readonly OptionValue[] | null;
  /** 2–5 short options (4 on phones); more or longer: a Select. */
  options: readonly SelectButtonOption[];
  multiple?: boolean;
  look?: SelectButtonStyle;
  iconOnly?: boolean;
}
