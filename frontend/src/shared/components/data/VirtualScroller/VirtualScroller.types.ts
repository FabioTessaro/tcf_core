import type { TextOverrides } from "@shared/i18n";

export interface VirtualRange {
  /** First index, inclusive. */
  start: number;
  /** Last index, exclusive. */
  end: number;
}

export interface VirtualScrollerProps<T = unknown> {
  /** The items loaded so far; with lazy loading, missing indices show placeholders. */
  items: readonly (T | undefined)[];
  /**
   * Every item's height (fixed, 26–44; 44+ on phones): px, or the name of a
   * size token ("--size-tree-row"). Variable heights are not supported.
   */
  itemSize: number | string;
  /** How many items there are, loaded or not (default items.length). */
  total?: number;
  /** A grid: whole rows of COLUMNS cards are drawn. */
  columns?: number;
  /** Gap between grid cells and rows, px. */
  gap?: number;
  /** Items drawn beyond each edge (default 10; 5 on phones). */
  buffer?: number;
  /** Below this many items everything is drawn (find in page and printing work); default 200. */
  threshold?: number;
  /** Lazy loading: chunk size requested by load (default 200; 100 on phones). */
  chunk?: number;
  /** The scroller's height (a CSS length); default: its container's. */
  height?: string;
  /** Role of the list (default list) and of each item's wrapper (default listitem; none leaves the roles and set positions to the slot). */
  role?: string;
  itemRole?: string;
  ariaLabel?: string;
  /** Unique key per item (default the index). */
  itemKey?: (item: T | undefined, index: number) => string | number;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "virtualScroller…": "…" }. */
  texts?: TextOverrides<"virtualScroller">;
}
