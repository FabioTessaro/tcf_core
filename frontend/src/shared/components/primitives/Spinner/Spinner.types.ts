import type { TextOverrides } from "@shared/i18n";

/** Spinner sizes (03.15): 16 in buttons and fields, 24 in panels, 40 in empty regions. */
export type SpinnerSize = "s" | "m" | "l";

/** Accent on surfaces; current takes the text colour (white on filled buttons). */
export type SpinnerTone = "accent" | "current";

export interface SpinnerProps {
  size?: SpinnerSize;
  tone?: SpinnerTone;
  /** What is loading, read by screen readers; defaults to "Loading…". */
  label?: string;
  /** Inside a control that sets aria-busy itself: no status role, no name. */
  decorative?: boolean;
  /** Show at once instead of after --delay-spinner (300 ms). */
  immediate?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "loading…": "…" }. */
  texts?: TextOverrides<"loading">;
}
