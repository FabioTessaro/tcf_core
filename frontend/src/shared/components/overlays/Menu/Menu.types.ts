import type { TextOverrides } from "@shared/i18n";
import type { RouteLocationRaw } from "vue-router";

import type { Placement } from "@shared/composables";

import type { IconName } from "@/icon-names";

/**
 * What a menu row is (07.05): an action or link (item), an independent
 * option (checkbox), one of a set (radio), a line between groups
 * (separator), a labelled group of rows (group; expandable when set) or
 * any content of the app (custom, drawn by the item slot).
 */
export type MenuItemKind = "item" | "checkbox" | "radio" | "separator" | "group" | "custom";

export interface MenuItem {
  /** Stable identity (default: the label). */
  key?: string;
  kind?: MenuItemKind;
  label?: string;
  icon?: IconName;
  /** A second line explaining the consequences. */
  description?: string;
  /** Keys of the shortcut, shown on the right ("mod", "S"). */
  shortcut?: readonly string[];
  /** A count on the right (18, accent). */
  badge?: number;
  disabled?: boolean;
  /** Why it is disabled: shown on hover and focus, read by screen readers. */
  disabledReason?: string;
  /** Destructive: last, after a separator, in danger. */
  danger?: boolean;
  /** Checkbox and radio rows: on. */
  checked?: boolean;
  /** The current page or choice: the 2 px accent edge, aria-current. */
  current?: boolean;
  /** A submenu (item) or the rows of a group. */
  items?: readonly MenuItem[];
  /** Groups: a header that opens and closes its rows. */
  expandable?: boolean;
  /** Expandable groups: open at first. */
  open?: boolean;
  /** A router link. */
  to?: RouteLocationRaw;
  /** An address outside the portal. */
  href?: string;
  target?: string;
  /** Run when chosen (also emitted as select). */
  run?: (item: MenuItem) => void;
  /** Stay open after running (toggles always do). */
  keepOpen?: boolean;
}

/** Why a menu closed. */
export type MenuCloseReason = "select" | "escape" | "outside" | "trigger" | "tab";

export interface MenuProps {
  items: readonly MenuItem[];
  /** Names the menu (aria-label); the sheet's title on phones (the target). */
  label: string;
  /** The sheet's second line on phones: the target's identifier. */
  subtitle?: string;
  /** In the page, in a bordered panel, instead of a popup. */
  inline?: boolean;
  /** Popup: shown (v-model:open). */
  open?: boolean;
  /** Popup: preferred placement (default bottom-start); flips to stay in view. */
  placement?: Placement;
  /** Popup: at least as wide as the anchor (split buttons). */
  matchWidth?: boolean;
  /** Popup without a trigger slot: the element it opens from. */
  anchor?: HTMLElement | null;
  /** Popup at a point (context menus), in viewport px. */
  point?: { x: number; y: number } | null;
  /** Opened from code: focus the first row (keyboard) or the menu (pointer, default). */
  focus?: "first" | "menu";
  /** Where focus goes on close (default the trigger or anchor). */
  returnFocus?: HTMLElement | null;
  /** A filter field on top: auto shows it over 10 rows. */
  filter?: boolean | "auto";
  /** Expandable groups: several open at once (default one). */
  multipleExpand?: boolean;
  /** Phones: no bottom sheet (a menu already inside a sheet or drawer). */
  noSheet?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "keys" | "loading" | "menu">;
}

/** What the trigger slot binds on its button. */
export interface MenuTriggerProps {
  ref: (element: unknown) => void;
  "aria-haspopup": "menu";
  "aria-expanded": boolean;
  "aria-controls": string;
  onClick: (event: MouseEvent) => void;
  onKeydown: (event: KeyboardEvent) => void;
}
