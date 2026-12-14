import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";

export type TabValue = string | number;

export interface TabItem {
  value: TabValue;
  /** 1–2 words, no wrapping. */
  label: string;
  /** Only together with the label. */
  icon?: IconName;
  /** What is inside; never a notification. */
  count?: number;
  disabled?: boolean;
  /** Contained tabs: can be closed (× and Delete). */
  closable?: boolean;
}

export interface TabsProps {
  tabs: readonly TabItem[];
  /** The active tab (v-model). */
  modelValue?: TabValue;
  /** Names the tab list. */
  label: string;
  /** Line (default) for views; contained for open documents the user can close. */
  variant?: "line" | "contained";
  /** Vertical: 4–10 sections of a settings page; a list that opens each section on phones. */
  orientation?: "horizontal" | "vertical";
  /** When tabs don't fit: scroll with arrows (default), or fold the last ones into More. */
  overflow?: "scroll" | "more";
  /** Render a panel only once it was shown (default), then keep it. */
  lazy?: boolean;
  /** Phones: swiping the panel changes tab (default true). */
  swipe?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "menu…": "…" }. */
  texts?: TextOverrides<"menu" | "scroll" | "tabs">;
}
