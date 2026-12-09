import type { TextOverrides } from "@shared/i18n";
import type { MenuItem } from "../Menu/Menu.types";

export interface ContextMenuProps {
  items: readonly MenuItem[];
  /** The target's name: the menu's label, the sheet's title on phones. */
  label: string;
  /** The target's identifier, the sheet's second line on phones. */
  subtitle?: string;
  /** The wrapping element (default div). */
  as?: string;
  /** Append the global menu's groups (This page, Anywhere) after the target's rows. */
  pageGroup?: boolean;
  disabled?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "contextMenu" | "keys" | "loading" | "menu">;
}
