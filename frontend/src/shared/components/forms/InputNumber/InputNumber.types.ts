import type { TextOverrides } from "@shared/i18n";
import type { FieldControlProps } from "@shared/composables";

/** Steppers (05.08): none, stacked arrows inside, buttons at the sides, or above and below. */
export type InputNumberStepper = "none" | "stacked" | "side" | "vertical";

export interface InputNumberProps extends FieldControlProps {
  /** The number, unformatted; null when empty. */
  modelValue?: number | null;
  min?: number;
  max?: number;
  /** Arrows and steppers change by this (Shift, Page Up / Down: ×10). */
  step?: number;
  /** Steppers; on phones stacked becomes side. */
  stepper?: InputNumberStepper;
  minFractionDigits?: number;
  maxFractionDigits?: number;
  /** An ISO 4217 code: formatted as an amount, its symbol as the prefix ("€"). */
  currency?: string;
  /** Thousands grouping on blur (default true). */
  grouping?: boolean;
  /** Fixed text before or after: units belong here, not in the label ("N·m", "%"). */
  prefix?: string;
  suffix?: string;
  placeholder?: string;
  /** Width by expected length, in characters. */
  chars?: number;
  /** Text alignment (default start; centred between side or vertical steppers). */
  align?: "start" | "end" | "center";
  name?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "form…": "…" }. */
  texts?: TextOverrides<"form" | "loading">;
}
