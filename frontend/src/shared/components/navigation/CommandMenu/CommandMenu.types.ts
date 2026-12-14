import type { TextOverrides } from "@shared/i18n";
import type { RouteLocationRaw } from "vue-router";

import type { IconName } from "@/icon-names";

export interface CommandItem {
  key?: string;
  label: string;
  icon?: IconName;
  /** A second line (a part's name under its number). */
  description?: string;
  /** Shown as key chips; the shortcut itself is registered elsewhere. */
  shortcut?: readonly string[];
  /** Other words it is found by. */
  keywords?: readonly string[];
  /** The heading it is listed under (default Actions). */
  group?: string;
  disabled?: boolean;
  to?: RouteLocationRaw;
  href?: string;
  run?: () => void;
  /** Opens a nested page of commands (Backspace on an empty field goes back). */
  page?: CommandPage;
}

export interface CommandPage {
  label: string;
  placeholder?: string;
  items: readonly CommandItem[];
}

/** Results for QUERY; the signal aborts when the query changes. */
export type CommandSearch = (query: string, signal: AbortSignal) => Promise<readonly CommandItem[]>;

export interface CommandMenuProps {
  /** The actions (and nested pages). */
  items: readonly CommandItem[];
  /** Names the dialog and the list. */
  label?: string;
  placeholder?: string;
  /** In the page instead of a dialog. */
  inline?: boolean;
  /** The dialog is shown (v-model:open). */
  open?: boolean;
  /** Shown while the field is empty. */
  recents?: readonly CommandItem[];
  /** Quick matches as the user types (names, numbers). */
  search?: CommandSearch;
  /** A slower, wider search: after a 600 ms pause or on Enter; five results at most. */
  deepSearch?: CommandSearch;
  /** Ctrl/⌘+K opens the dialog. */
  hotkey?: boolean;
  /** Render a trigger button with the shortcut hint. */
  trigger?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "cancel" | "command" | "keys" | "loading" | "sideBar">;
}
