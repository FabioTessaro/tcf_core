import type { TextOverrides } from "@shared/i18n";

/** What it has to stay clear of at the bottom of the screen. */
export type ScrollTopClearance = "none" | "speed-dial" | "bar";

export interface ScrollTopProps {
  /**
   * A scroll area to return to the top (place the button inside it): small
   * and outlined in the area's corner. Without it, the page.
   */
  target?: HTMLElement | null;
  /** Sits above a floating speed dial or a bottom bar, never on top of them. */
  clearance?: ScrollTopClearance;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "loading" | "scrollTop">;
}
