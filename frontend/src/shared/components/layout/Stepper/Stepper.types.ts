import type { TextOverrides } from "@shared/i18n";

export type StepValue = string | number;

export interface StepItem {
  value: StepValue;
  /** Short: a noun ("Supplier"). */
  label: string;
  /** Can be skipped with Next; said under the label. */
  optional?: boolean;
  /** Errors inside: a red marker and the count, kept until fixed. */
  errors?: number;
  disabled?: boolean;
  /** Vertical: the one-line summary of a finished step. */
  summary?: string;
}

export interface StepperProps {
  steps: readonly StepItem[];
  /** The current step (v-model). */
  modelValue?: StepValue;
  /** Names the steps (the list and the live region). */
  label: string;
  /**
   * Horizontal with labels beside (default), labels below (narrow
   * containers), vertical with fields inline (panels, drawers), or a
   * process bar (a status, not navigation).
   */
  layout?: "horizontal" | "below" | "vertical" | "process";
  /** Slanted markers (sheared 10°). */
  slanted?: boolean;
  /** Only reached steps can be opened; Next checks the current one (default). */
  linear?: boolean;
  /** Steps already finished (default: those before the current). */
  completed?: readonly StepValue[];
  /** Checks the current step before Next; false keeps it. */
  validate?: (value: StepValue) => boolean | Promise<boolean>;
  /** Back and Next under the content (default true; always a bottom bar on phones). */
  actions?: boolean;
  /** The last Next ("Submit"). */
  finishLabel?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "loading" | "stepper">;
}
