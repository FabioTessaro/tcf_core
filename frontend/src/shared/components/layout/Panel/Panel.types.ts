import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";

/** A header action: an icon button with a tooltip. */
export interface PanelAction {
  key?: string;
  label: string;
  icon: IconName;
  disabled?: boolean;
  disabledReason?: string;
  run?: () => void;
}

export interface PanelProps {
  /** The region's name, in the header. */
  title: string;
  icon?: IconName;
  /** A count after the title ("12"). */
  count?: number | string;
  /** Up to three show as icon buttons; the rest fold into "more" (all of them but one on phones). */
  actions?: readonly PanelAction[];
  /** The title row toggles the body. */
  collapsible?: boolean;
  /** Collapsed to its header (v-model:collapsed). */
  collapsed?: boolean;
  /** Shown in the header while collapsed ("3 files"). */
  summary?: string;
  /** Reading pages: no frame, a rule under the header. */
  subtle?: boolean;
  /** The title's heading level (default 2). */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Remember the collapsed state on the account under this key: `<app>.<feature>.<name>` (FE-SDK-004). */
  persist?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "loading" | "menu">;
}
