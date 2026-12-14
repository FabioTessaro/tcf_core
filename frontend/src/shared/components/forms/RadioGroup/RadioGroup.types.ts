import type { FieldControlProps } from "@shared/composables";

import type { OptionValue } from "../OptionList";

export interface RadioOption {
  value: OptionValue;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps extends Omit<FieldControlProps, "size" | "variant" | "fluid"> {
  /** The chosen value; pre-choose the safest or most common one. */
  modelValue?: OptionValue | null;
  /** The choices (2 to 6); or RadioButtons in the default slot. */
  options?: readonly RadioOption[];
  /** Side by side: only for 2–3 short options (stacked on phones). */
  orientation?: "vertical" | "horizontal";
  /** Choices with a line of detail: cards, the whole card the target. */
  cards?: boolean;
  name?: string;
}
