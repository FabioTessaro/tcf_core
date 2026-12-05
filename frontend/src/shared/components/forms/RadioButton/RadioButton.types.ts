import type { IconName } from "@/icon-names";

import type { OptionValue } from "../OptionList";

export interface RadioButtonProps {
  /** The value it chooses. */
  value: OptionValue;
  label?: string;
  /** A line of detail (cards). */
  description?: string;
  /** Cards: an icon at the start. */
  icon?: IconName;
  disabled?: boolean;
  id?: string;
  /** Alone, outside a RadioGroup: the chosen value and the group's name. */
  modelValue?: OptionValue | null;
  name?: string;
}
