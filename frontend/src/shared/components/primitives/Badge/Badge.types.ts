import type { TextOverrides } from "@shared/i18n";

/** Badge forms (03.03): a dot, or a count. */
export type BadgeKind = "dot" | "count";

/**
 * Neutral by default; accent for the current item; on-solid inside solid
 * buttons; danger only for things that need action, and for overlays.
 */
export type BadgeTone = "neutral" | "accent" | "danger" | "on-solid";

export interface BadgeProps {
  kind?: BadgeKind;
  /** The count; over MAX it shows "MAX+". */
  count?: number;
  max?: number;
  /** Defaults: neutral inline, danger as an overlay. */
  tone?: BadgeTone;
  /**
   * What the badge means, for screen readers ("4 new"); the visual mark is
   * then hidden from them. Without it a dot is silent and a count reads as
   * its number.
   */
  label?: string;
  /** Announce changes of the label politely, at most once a minute. */
  announce?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge">;
}
