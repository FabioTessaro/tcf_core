import type { IconName } from "@/icon-names";

/**
 * text: a unit, currency or prefix (part of the control's description);
 * icon: a decorative icon; button: a secondary outlined, square Button;
 * control: a Select or other field joined to the input; checkbox: turns the
 * input on or off.
 */
export type InputGroupAddonKind = "text" | "icon" | "button" | "control" | "checkbox";

export interface InputGroupAddonProps {
  kind?: InputGroupAddonKind;
  /** Icon add-ons. */
  icon?: IconName;
  /** Checkbox add-ons: on (v-model); off disables the input. */
  modelValue?: boolean;
  /** Checkbox add-ons: its name ("Override torque"). */
  label?: string;
}
