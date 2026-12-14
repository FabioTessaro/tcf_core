import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";

/** The line the actions open along, away from the nearest edge; auto picks it. */
export type SpeedDialDirection = "up" | "down" | "left" | "right" | "auto";

export interface SpeedDialItem {
  key: string;
  /** The action's name: tooltip on desktop, a visible label on phones. */
  label: string;
  icon: IconName;
  disabled?: boolean;
  /** Why it is disabled (tooltip on desktop, under the label on phones). */
  disabledReason?: string;
}

export interface SpeedDialProps {
  /** Three to six related actions. */
  items: readonly SpeedDialItem[];
  /** The trigger's name: "Add", "Create". */
  label: string;
  /** The trigger's icon (default add); it turns into × when open. */
  icon?: IconName;
  direction?: SpeedDialDirection;
  /** Open (v-model:open). */
  open?: boolean;
  /** Fixed in the bottom-right corner of the screen (24 from the edges; 16 above the tab bar on phones). */
  floating?: boolean;
  /** Open on hover after 200 ms (desktop toolbars only). */
  hoverOpen?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "loading">;
}
