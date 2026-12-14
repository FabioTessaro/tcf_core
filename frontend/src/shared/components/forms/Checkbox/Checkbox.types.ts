import type { FieldControlProps } from "@shared/composables";

import type { OptionValue } from "../OptionList";

export interface CheckboxProps extends Omit<FieldControlProps, "variant" | "size" | "fluid"> {
  /** On or off; or, with value, the list of chosen values of a group. */
  modelValue?: boolean | readonly OptionValue[];
  /** In a group bound to one list: the value this box adds. */
  value?: OptionValue;
  /** The visible label, always to the right (or the default slot). */
  label?: string;
  /** A line of detail under the label. */
  description?: string;
  /** A parent whose children are partly chosen: a bar, "mixed". Clicking chooses all. */
  indeterminate?: boolean;
  name?: string;
}
