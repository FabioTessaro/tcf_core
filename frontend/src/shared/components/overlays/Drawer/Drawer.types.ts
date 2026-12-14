import type { TextOverrides } from "@shared/i18n";

/** Right for filters and details, left only for navigation; phones use the bottom. */
export type DrawerPosition = "right" | "left";

/** 320 · 400 · 560 wide. */
export type DrawerSize = "s" | "m" | "l";

/**
 * Modal when the drawer is the task (over a scrim); push to keep the whole
 * page in view (the page shrinks); slide when the page must not reflow (it
 * moves out at its full width).
 */
export type DrawerMode = "modal" | "push" | "slide";

export interface DrawerProps {
  /** Shown (v-model:open). */
  open: boolean;
  title: string;
  position?: DrawerPosition;
  size?: DrawerSize;
  /** Push and slide need the page in the page slot; without it the drawer is modal. */
  mode?: DrawerMode;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "loading">;
}
