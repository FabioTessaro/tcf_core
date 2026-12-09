import type { TextOverrides } from "@shared/i18n";

/** Fill colours (03.12): accent while working, success when done well, danger when failing. */
export type ProgressTone = "accent" | "success" | "danger";

export interface ProgressBarProps {
  /** What is progressing; the bar's accessible name. */
  label: string;
  /** Progress so far; leave it out while the length is unknown (indeterminate). */
  value?: number;
  max?: number;
  tone?: ProgressTone;
  /** Show the value as a percentage next to the label (default true). */
  showValue?: boolean;
  /** Time left, when known ("2 min left"). */
  timeLeft?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "progress…": "…" }. */
  texts?: TextOverrides<"progress">;
}
