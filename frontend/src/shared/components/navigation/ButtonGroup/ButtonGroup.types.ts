import type { TextOverrides } from "@shared/i18n";
import type { ButtonSize } from "../../primitives/Button";

import type { IconName } from "@/icon-names";

/** One command of a group: it runs and springs back; it never holds a value. */
export interface ButtonGroupItem {
  key?: string;
  label: string;
  icon?: IconName;
  /** Show only the icon (label as name and tooltip). */
  iconOnly?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  shortcut?: readonly string[];
  run?: () => void;
}

/**
 * Outlined (default) for icon or labelled actions; primary (solid, 1 px
 * gaps, the last item cut); subtle (text); contrast (ink).
 */
export type ButtonGroupVariant = "outlined" | "primary" | "subtle" | "contrast";

export interface ButtonGroupProps {
  items: readonly ButtonGroupItem[];
  /** Names the group (role group). */
  label: string;
  variant?: ButtonGroupVariant;
  size?: ButtonSize;
  /** Items visible before the rest fold into More (default all that fit; 3 on phones). */
  max?: number;
  /** Phones: split the full width evenly. */
  fullWidth?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "loading" | "menu">;
}
