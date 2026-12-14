import type { TextOverrides } from "@shared/i18n";

/**
 * Full (default): page numbers in a window around the current one, with
 * first, previous, next and last; simple: Previous and Next with labels;
 * compact: previous, "Page n of m", next (narrow regions, always on phones).
 */
export type PaginatorVariant = "full" | "simple" | "compact";

export interface PaginatorProps {
  /** The current page, from 1 (v-model:page). */
  page: number;
  /** Rows per page (v-model:rows). */
  rows: number;
  /** Rows to page through: the matches when filtered. */
  total: number;
  variant?: PaginatorVariant;
  /** Page buttons around the current one (default 5); first and last always show. */
  window?: number;
  /** The rows-per-page choices (default 10, 20, 50, 100); empty hides the choice. */
  rowsOptions?: readonly number[];
  /** A "Go to page" field. */
  jump?: boolean;
  /**
   * Filtering: the total before the filters. The range then reads as
   * matches of total, with Clear (emits clear-filters).
   */
  totalAll?: number;
  /**
   * Selection across pages: how many rows are selected. Shows the count, a
   * box that clears it and "Select all {total}" (emits select-all, clear-selection).
   */
  selected?: number;
  /** What the rows are, for the accessible range ("Assemblies 1–10 of 36"). */
  itemsLabel?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<
    "badge" | "button" | "chip" | "close" | "form" | "loading" | "paginator" | "selection"
  >;
}
