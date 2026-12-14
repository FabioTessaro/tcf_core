import type { TextOverrides } from "@shared/i18n";
import type { ButtonFill, ButtonSeverity, ButtonSize } from "../../primitives/Button";
import type { MenuItem } from "../../overlays/Menu/Menu.types";

import type { IconName } from "@/icon-names";

export interface SplitButtonProps {
  /** The main action: the most likely choice; the menu never repeats it. */
  label: string;
  /** The alternatives; destructive ones last, after a separator. */
  items: readonly MenuItem[];
  /** Names the toggle ("More release options"); default "More: {label}". */
  menuLabel?: string;
  icon?: IconName;
  /** The main part shows only its icon (label as name and tooltip). */
  iconOnly?: boolean;
  severity?: ButtonSeverity;
  fill?: Exclude<ButtonFill, "link">;
  size?: ButtonSize;
  /** The far end slants at 10°: primary solid and outlined only. */
  slanted?: boolean;
  /** Both halves. */
  disabled?: boolean;
  /** Only the main part; the alternatives stay available. */
  mainDisabled?: boolean;
  /** Only the toggle. */
  menuDisabled?: boolean;
  disabledReason?: string;
  /** Both halves blocked; the toggle stays visible but inert. */
  loading?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "loading" | "menu">;
}
