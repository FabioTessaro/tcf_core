import type { TextOverrides } from "@shared/i18n";
import type { RouteLocationRaw } from "vue-router";

import type { MenuItem } from "../../overlays/Menu/Menu.types";

import type { IconName } from "@/icon-names";

export interface BreadcrumbItem {
  label: string;
  to?: RouteLocationRaw;
  href?: string;
  /** The level's type icon (with showIcons). */
  icon?: IconName;
  /** The level's siblings, listed from a menu on the segment. */
  siblings?: readonly MenuItem[];
}

export interface BreadcrumbProps {
  /** From the root to the current page (the last, plain text). */
  items: readonly BreadcrumbItem[];
  /** Slash at 10° (default) or chevron. */
  separator?: "slash" | "chevron";
  /** The first level as a home icon. */
  home?: boolean;
  /** Each level shows its type icon. */
  showIcons?: boolean;
  /** Small (12) under dense headers. */
  small?: boolean;
  /** Phones: only the parent as a back link (default), or the whole trail scrolling. */
  mobile?: "parent" | "scroll";
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "breadcrumb…": "…" }. */
  texts?: TextOverrides<"breadcrumb">;
}
