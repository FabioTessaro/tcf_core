import type { MenuItem } from "../../overlays/Menu/Menu.types";

export interface MenuBarMenu {
  key?: string;
  /** The trigger's label ("File"). */
  label: string;
  items: readonly MenuItem[];
}

export interface MenuBarProps {
  menus: readonly MenuBarMenu[];
  /** Names the menu bar ("Viewer"). */
  label: string;
  /** Dark bar (tools such as a viewer). */
  dark?: boolean;
}
