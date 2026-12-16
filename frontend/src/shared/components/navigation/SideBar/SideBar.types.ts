import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";

import type { NavLink } from "../nav-link";

/** A hover action: an icon button on the row, named with the item ("Add: Drafts"). */
export interface SideBarAction {
  key?: string;
  label: string;
  icon: IconName;
  run?: (link: SideBarLink) => void;
}

export interface SideBarLink extends NavLink {
  /** Up to two hover actions (on hover and focus; a long-press sheet on phones). */
  actions?: readonly SideBarAction[];
  /** Up to three levels in all. */
  items?: readonly SideBarLink[];
}

export interface SideBarSection {
  /** A group label (10 / 700 caps); hidden in the rail. */
  label?: string;
  items: readonly SideBarLink[];
}

export interface SideBarProps {
  sections: readonly SideBarSection[];
  /** Pinned at the bottom: settings, help. */
  bottom?: readonly SideBarLink[];
  /** Names the navigation landmark. */
  label: string;
  /** The current destination's key (aria-current="page"); its parents open. */
  current?: string;
  /** default: flush with a hairline; floating: inset with a shadow; inset: on the page tint. */
  variant?: "default" | "floating" | "inset";
  /** What collapsing does: a 48 icon rail, off-canvas, or nothing. */
  collapsible?: "rail" | "offcanvas" | "none";
  /** Collapsed (v-model:collapsed). */
  collapsed?: boolean;
  side?: "left" | "right";
  /**
   * Off-canvas: push (the page reflows), slide (the page keeps its width and
   * moves aside) or overlay (over the page; with a backdrop it is modal).
   */
  mode?: "push" | "slide" | "overlay";
  backdrop?: boolean;
  /** Drag the edge rail to resize, 200–400 (clicking it toggles). */
  resizable?: boolean;
  /** Remembers collapsed, width and open groups on the account under this key: `<app>.<feature>.<name>` (FE-SDK-004). */
  persist?: string;
  /** Ctrl/⌘+B toggles it (one bar per page should own it). */
  shortcut?: boolean;
  /** Phones: the drawer is open (v-model:drawer). */
  drawer?: boolean;
  /** Phones: an 85 % drawer or the full screen. */
  mobile?: "drawer" | "fullscreen";
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "loading" | "sideBar">;
}
