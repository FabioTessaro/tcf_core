import type { TextOverrides } from "@shared/i18n";

export interface ScrollAreaProps {
  /** Vertical (lists in panels, menus) or horizontal (rows of chips or cards). */
  orientation?: "vertical" | "horizontal";
  /**
   * Names the region; it is then focusable when nothing inside is (the keys
   * scroll it). Required when the content has no controls.
   */
  label?: string;
  /** The region's height (vertical) as a CSS length; or size it from outside. */
  maxHeight?: string;
  /** Horizontal: snap to the items. */
  snap?: boolean;
  /** Horizontal: arrow buttons at the edges (hidden on phones); default off, the scrollbar shows. */
  arrows?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "scroll…": "…" }. */
  texts?: TextOverrides<"scroll">;
}
