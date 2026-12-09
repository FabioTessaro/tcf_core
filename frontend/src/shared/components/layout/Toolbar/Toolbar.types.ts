import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";

export interface ToolbarTool {
  key?: string;
  label: string;
  icon?: IconName;
  /** Show the label too (default: icon only when there is an icon). */
  showLabel?: boolean;
  /** A toggle tool: on (aria-pressed); in an exclusive group: chosen. */
  pressed?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  shortcut?: readonly string[];
  run?: (tool: ToolbarTool) => void;
}

export interface ToolbarGroup {
  key?: string;
  /** Names the group (exclusive groups need it). */
  label?: string;
  /** One of the group is chosen (radio semantics). */
  exclusive?: boolean;
  tools: readonly ToolbarTool[];
}

export interface ToolbarProps {
  /** Names the toolbar. */
  label: string;
  /** Views and tools, in groups split by dividers; the last ones fold into More first. */
  groups?: readonly ToolbarGroup[];
  /** Subtle: 40 high in panel headers, no frame. */
  subtle?: boolean;
  /** Rows selected: the contextual bar replaces the toolbar ("2 selected"). */
  selected?: number;
  /** Phones: the end slot (primary, filter) moves to a bottom action bar. */
  bottomBar?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "loading" | "menu" | "selection">;
}
