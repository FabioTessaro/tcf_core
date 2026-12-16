import type { TextOverrides } from "@shared/i18n";
import type { InjectionKey, Ref } from "vue";
import type { IconName } from "@/icon-names";
import type { RouteLocationRaw } from "vue-router";

/** List for reading (default); grid of cards for recognising things by picture. */
export type DataViewLayout = "list" | "grid";

export type SortOrder = "asc" | "desc";

export interface DataViewSort {
  field: string;
  order: SortOrder;
}

/** A field the view can be sorted by. */
export interface DataViewSortField {
  value: string;
  label: string;
  /** The direction's words for this field ("Oldest first"); default "Ascending". */
  asc?: string;
  /** Default "Descending" ("Newest first"). */
  desc?: string;
  /** The order picked with the field (default asc). */
  order?: SortOrder;
}

/**
 * Paginator (default; "Load more" on phones), Load more, infinite scroll
 * (the next rows load as the end comes into view), or none (everything).
 */
export type DataViewPaging = "paginator" | "load-more" | "infinite" | "none";

/**
 * What a lazy view asks its owner for (emitted as `query`). With paging by
 * paginator the owner replaces items with the page; with Load more and
 * infinite scroll it appends the page to the items it has (append), or
 * starts over (a sort change: append false, page 1).
 */
export interface DataViewQuery {
  page: number;
  rows: number;
  /** Index of the page's first row: (page - 1) × rows. */
  first: number;
  sort: DataViewSort | undefined;
  append: boolean;
}

export interface DataViewRecord {
  key: string | number;
}

export interface DataViewProps<T extends DataViewRecord> {
  /**
   * Client mode (default): every record; the view sorts and pages them.
   * Lazy mode: the rows the owner has loaded (the page, or every page so far).
   */
  items: readonly T[];
  /** The heading ("Parts"). */
  title: string;
  /** Heading level (default 2). */
  headingLevel?: 2 | 3 | 4;
  /** Records there are; default items.length (client) and required when lazy. */
  total?: number;
  /** The owner sorts and pages: the view emits `query` and shows what it gets. */
  lazy?: boolean;
  /**
   * Loading: skeletons when there is nothing to show yet (first load, a filter
   * change: the owner empties items), otherwise the rows dim under a spinner
   * (a page or sort change) or the Load more button spins (more rows).
   */
  loading?: boolean;
  /** v-model:layout. */
  layout?: DataViewLayout;
  /** Offer the grid layout (default true); false: a list only, no toggle. */
  grid?: boolean;
  /** Remember the layout (and sort) on the account under this key: `<app>.<feature>.<name>` (FE-SDK-004). */
  persistKey?: string;
  /** Fields to sort by; none: no sort control. */
  sortFields?: readonly DataViewSortField[];
  /** v-model:sort. */
  sort?: DataViewSort;
  /** Client mode: how two records compare on FIELD (default: their values, numbers then text). */
  compare?: (a: T, b: T, field: string) => number;
  paging?: DataViewPaging;
  /** Rows per page (default 12). */
  rows?: number;
  /** v-model:page (1-based). With Load more and infinite scroll: the pages loaded. */
  page?: number;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<
    | "badge"
    | "button"
    | "chip"
    | "close"
    | "dataView"
    | "form"
    | "loading"
    | "paginator"
    | "selection"
  >;
}

/** What DataViewItem reads from the view around it. */
export interface DataViewContext {
  layout: Readonly<Ref<DataViewLayout>>;
}

export const dataViewKey: InjectionKey<DataViewContext> = Symbol("data-view");

export interface DataViewItemProps {
  title: string;
  /** Mono identifier under the title ("TCF-INL-0420"). */
  code?: string;
  /** The thumbnail's placeholder icon (default view_in_ar) when there is no image. */
  icon?: IconName;
  /** The thumbnail; decorative unless imageAlt says what it shows. */
  image?: string;
  imageAlt?: string;
  /** The item opens this (one link over the item). Neither: a button (select). */
  to?: RouteLocationRaw;
  href?: string;
}
