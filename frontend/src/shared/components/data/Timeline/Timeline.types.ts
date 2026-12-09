import type { TextOverrides } from "@shared/i18n";

/** Filled for done, ringed for the current step, outlined for what is to come; failed in danger. */
export type TimelineState = "done" | "current" | "upcoming" | "failed";

/**
 * Vertical: content left of the line (default), right of it, alternating,
 * or opposite (dates on the left). Horizontal: up to six milestones, the
 * titles under the line or alternating.
 */
export type TimelineLayout =
  "left" | "right" | "alternate" | "opposite" | "horizontal" | "horizontal-alternate";

export interface TimelineEvent {
  key: string | number;
  title: string;
  /** As shown, mono: "12 Sep", "Today". */
  date?: string;
  /** A second line: who, or a status ("planned"). */
  subtitle?: string;
  state?: TimelineState;
}

export interface TimelineProps {
  /** In reading order: plans oldest first, history as it happened. */
  events: readonly TimelineEvent[];
  layout?: TimelineLayout;
  /** Events are buttons that open their detail in place (the detail slot). */
  interactive?: boolean;
  /** Open events (v-model:open). */
  open?: readonly (string | number)[];
  /** Phones: longer detail opens in a sheet instead of in place. */
  detailSheet?: boolean;
  /** Fold this many first events behind "Show n earlier". */
  earlier?: number;
  /** Names the list ("Release history"). */
  ariaLabel?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "loading" | "timeline">;
}
