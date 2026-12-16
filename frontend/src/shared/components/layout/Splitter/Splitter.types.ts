import type { TextOverrides } from "@shared/i18n";

export interface SplitterPane {
  /** The pane's slot name. */
  key: string;
  /** Names the pane (the gutter's label, the phone sheet's title). */
  label: string;
  /** Default share in % (the rest is split evenly). */
  size?: number;
  /** Minimum in px (default 240; 96 when stacked); dragging stops there. */
  min?: number;
  /** Maximum in px (default none). */
  max?: number;
  /** Never collapses to its edge. */
  required?: boolean;
}

export interface SplitterProps {
  panes: readonly SplitterPane[];
  /** Panes side by side (default) or stacked top to bottom. */
  orientation?: "horizontal" | "vertical";
  /** Remember the sizes on the account under this key: `<app>.<feature>.<name>` (FE-SDK-004). */
  persist?: string;
  /**
   * Phones: no splitter. Stack the panes (default), or show the first and
   * open the others as a sheet from a button.
   */
  mobile?: "stack" | "sheet";
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "loading" | "splitter">;
}
