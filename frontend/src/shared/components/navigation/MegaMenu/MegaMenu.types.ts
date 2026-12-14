import type { TextOverrides } from "@shared/i18n";
import type { RouteLocationRaw } from "vue-router";

import type { IconName } from "@/icon-names";

export interface MegaMenuLink {
  label: string;
  to?: RouteLocationRaw;
  href?: string;
  description?: string;
  icon?: IconName;
}

export interface MegaMenuColumn {
  /** The column head (10 / 700 caps); a group label on phones. */
  heading: string;
  links: readonly MegaMenuLink[];
}

export interface MegaMenuSection {
  key?: string;
  label: string;
  icon?: IconName;
  /** 2–4 columns. */
  columns: readonly MegaMenuColumn[];
}

export interface MegaMenuProps {
  sections: readonly MegaMenuSection[];
  /** Names the navigation. */
  label: string;
  /** Horizontal across a bar (up to five sections) or a vertical category list. */
  orientation?: "horizontal" | "vertical";
  /** Horizontal: full width under the bar (default) or content width under the trigger. */
  width?: "full" | "content";
  /** Open on hover too (150 in, 300 out; never on touch). Click always opens. */
  hover?: boolean;
  /** Phones: an accordion in the drawer (up to five sections) or a drill-down (deep). */
  mobile?: "accordion" | "drill";
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "loading" | "menu" | "menuBar">;
}
