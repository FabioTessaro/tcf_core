<script setup lang="ts" generic="T extends DataViewRecord">
// Data view (10.02): records shown as items rather than columns, a list for
// reading or a grid of cards for recognising things by picture, with the
// same sort and paging in both. A 44 header (title, count, sort, layout;
// 40 on phones) over a list of listitems (each one link or button: the item
// slot, usually a DataViewItem) and the paging.
//
// Two modes. Client (default): given every record, the view sorts (field
// and direction, by `compare` or the field's values) and pages them itself.
// Lazy: the owner sorts and pages; the view emits `query` (page, rows,
// first, sort, append) on mount and on every change, and shows the items
// and total it is given back with `loading` while they come.
//
// Layout: a select button (radio group "Layout"), remembered under
// persistKey; on phones one icon button switches to the other layout, and
// the grid has two columns. The switch cross-fades (200). Sort: one control
// (a sheet on phones). Paging: paginator (desktop default), Load more
// (phones always instead of the paginator), infinite scroll, or none.
//
// Loading keeps the layout: skeletons of the same shape when there is
// nothing to show yet (first load; after a filter change the owner empties
// items); otherwise a page or sort change dims the items to 35 % under a
// spinner chip ("Loading page 2…"), and more rows spin the Load more
// button or the "Loading more…" row. Never both. aria-busy on the view,
// "Loading page 2" announced; after Load more focus moves to the first new
// item and the count loaded is announced. Items fade in (160).
import { computed, nextTick, onMounted, onScopeDispose, provide, ref, watch } from "vue";

import { announce, useFieldId, usePersistedState, usePhone, useTexts } from "@shared/composables";
import { formatNumber } from "@shared/utils";

import { SkeletonShape } from "../../feedback/SkeletonShape";
import { SelectButton } from "../../forms/SelectButton";
import { Button } from "../../primitives/Button";
import { Spinner } from "../../primitives/Spinner";
import { LoadMore } from "../LoadMore";
import { Paginator } from "../Paginator";

import { sortItems, visibleSlice } from "./data-view-model";
import {
  dataViewKey,
  type DataViewLayout,
  type DataViewProps,
  type DataViewQuery,
  type DataViewRecord,
  type DataViewSort,
} from "./DataView.types";
import SortControl from "./DataViewSort.vue";

const props = withDefaults(defineProps<DataViewProps<T>>(), {
  headingLevel: 2,
  total: undefined,
  lazy: false,
  loading: false,
  layout: undefined,
  grid: true,
  persistKey: undefined,
  sortFields: () => [],
  sort: undefined,
  compare: undefined,
  paging: "paginator",
  rows: 12,
  page: undefined,
});

const emit = defineEmits<{
  "update:layout": [layout: DataViewLayout];
  "update:sort": [sort: DataViewSort];
  "update:page": [page: number];
  /** Lazy mode: load these rows. */
  query: [query: DataViewQuery];
}>();

defineSlots<{
  /** One record: a DataViewItem, or anything that is one link or button. */
  item?(props: { item: T; index: number; layout: DataViewLayout }): unknown;
  /** In the header, before the sort: filters, an action. */
  actions?(): unknown;
  /** Nothing to show and not loading. */
  empty?(): unknown;
}>();

const { t, locale } = useTexts(() => props.texts);
const phone = usePhone();
const id = useFieldId("data-view");
const number = (value: number) => formatNumber(value, locale.value);

// --- Layout -------------------------------------------------------------------------

const isLayout = (value: unknown): value is DataViewLayout => value === "list" || value === "grid";
const remembered = usePersistedState<DataViewLayout>(
  props.persistKey ? `data-view:${props.persistKey}:layout` : undefined,
  "list",
  { validate: isLayout },
);
const layout = computed<DataViewLayout>(() =>
  props.grid ? (props.layout ?? remembered.value) : "list",
);

function setLayout(value: unknown): void {
  if (!isLayout(value) || value === layout.value) return;
  remembered.value = value;
  emit("update:layout", value);
}

provide(dataViewKey, { layout });

const layoutOptions = computed(() => [
  { value: "list", label: t("common.dataView.list"), icon: "view_list" as const },
  { value: "grid", label: t("common.dataView.grid"), icon: "grid_view" as const },
]);

// --- Sort ---------------------------------------------------------------------------

const isSort = (value: unknown): value is DataViewSort =>
  !!value &&
  typeof value === "object" &&
  typeof Reflect.get(value, "field") === "string" &&
  ["asc", "desc"].includes(Reflect.get(value, "order") as string);
const firstSort = (): DataViewSort | undefined => {
  const first = props.sortFields[0];
  return first ? { field: first.value, order: first.order ?? "asc" } : undefined;
};
const rememberedSort = usePersistedState<DataViewSort | undefined>(
  props.persistKey ? `data-view:${props.persistKey}:sort` : undefined,
  undefined,
  { validate: isSort },
);
const sort = computed<DataViewSort | undefined>(() => {
  const value = props.sort ?? rememberedSort.value;
  return value && props.sortFields.some((field) => field.value === value.field)
    ? value
    : firstSort();
});

function setSort(next: DataViewSort): void {
  rememberedSort.value = next;
  emit("update:sort", next);
  const field = props.sortFields.find((item) => item.value === next.field);
  const order = next.order === "asc" ? field?.asc : field?.desc;
  announce(
    t("common.dataView.sorted", {
      field: field?.label ?? next.field,
      order:
        order ??
        t(next.order === "asc" ? "common.dataView.ascending" : "common.dataView.descending"),
    }),
  );
  go(1, { sort: next, replace: true });
}

// --- Paging -------------------------------------------------------------------------

const paging = computed(() =>
  phone.value && props.paging === "paginator" ? "load-more" : props.paging,
);
const appending = computed(() => paging.value === "load-more" || paging.value === "infinite");

const ownPage = ref(1);
const page = computed(() => props.page ?? ownPage.value);
watch(
  () => props.page,
  (value) => value !== undefined && (ownPage.value = value),
);

const total = computed(() => props.total ?? props.items.length);
const sorted = computed(() =>
  props.lazy ? props.items : sortItems(props.items, sort.value, props.compare, locale.value),
);
const shown = computed(() =>
  props.lazy ? props.items : visibleSlice(sorted.value, paging.value, page.value, props.rows),
);
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / Math.max(1, props.rows))));

/** A page or sort change in progress: the items on screen dim under the spinner. */
const replacing = ref<"page" | "sort">();
/** Load more: where the new rows start, to move focus there. */
let focusFrom: number | undefined;

function query(next: number, sortBy: DataViewSort | undefined, append: boolean): void {
  emit("query", {
    page: next,
    rows: props.rows,
    first: (next - 1) * props.rows,
    sort: sortBy,
    append,
  });
}

function go(next: number, options: { sort?: DataViewSort; replace?: boolean } = {}): void {
  const target = Math.min(Math.max(1, next), pageCount.value);
  const more = appending.value && !options.replace && target > page.value;
  if (more) focusFrom = shown.value.length;
  ownPage.value = target;
  emit("update:page", target);
  if (!props.lazy) {
    if (more) nextTick(focusNew);
    return;
  }
  if (!more) {
    replacing.value = options.sort ? "sort" : "page";
    if (!options.sort) announce(t("common.dataView.loadingPage", { page: number(target) }));
  }
  query(target, options.sort ?? sort.value, more);
}

function loadMore(): void {
  if (props.loading || shown.value.length >= total.value) return;
  go(page.value + 1);
}

watch(
  () => props.loading,
  (loading) => {
    if (loading) return;
    replacing.value = undefined;
    if (focusFrom !== undefined) nextTick(focusNew);
  },
);

const root = ref<HTMLElement>();

function focusNew(): void {
  const from = focusFrom;
  focusFrom = undefined;
  if (from === undefined || from >= shown.value.length) return;
  announce(
    t("common.paginator.loaded", {
      count: number(shown.value.length - from),
      shown: number(shown.value.length),
      total: number(total.value),
    }),
  );
  const item = root.value?.querySelectorAll<HTMLElement>(".data-view-entry").item(from);
  const target =
    item?.querySelector<HTMLElement>("a[href], button:not(:disabled), [tabindex]") ?? item;
  target?.focus({ preventScroll: false });
}

function onPaginator(next: number): void {
  go(next);
  root.value?.scrollIntoView?.({ block: "nearest" });
}

// Infinite scroll: the next rows load as the end comes within 200 px.
const sentinel = ref<HTMLElement>();
let observer: IntersectionObserver | undefined;
watch(
  [sentinel, paging],
  ([element, mode]) => {
    observer?.disconnect();
    observer = undefined;
    if (!element || mode !== "infinite" || typeof IntersectionObserver === "undefined") return;
    observer = new IntersectionObserver(
      (entries) => entries.some((entry) => entry.isIntersecting) && loadMore(),
      { rootMargin: "200px" },
    );
    observer.observe(element);
  },
  { flush: "post" },
);
onScopeDispose(() => observer?.disconnect());

onMounted(() => {
  if (props.lazy) query(page.value, sort.value, false);
});

// --- States -------------------------------------------------------------------------

const skeleton = computed(() => props.loading && !shown.value.length);
const dimmed = computed(() => props.loading && !!shown.value.length && !!replacing.value);
const moreLoading = computed(() => props.loading && !!shown.value.length && !replacing.value);
const skeletonCount = computed(() =>
  Math.min(props.rows, layout.value === "grid" ? (phone.value ? 4 : 6) : 3),
);
const spinnerLabel = computed(() =>
  replacing.value === "page"
    ? t("common.dataView.loadingPage", { page: number(page.value) })
    : t("common.dataView.loading"),
);
const heading = computed(() => `h${props.headingLevel}`);
</script>

<template>
  <section
    ref="root"
    class="data-view"
    :aria-labelledby="`${id}-title`"
    :aria-busy="props.loading || undefined"
    :data-layout="layout"
  >
    <header class="data-view-header">
      <component :is="heading" :id="`${id}-title`" class="data-view-title">
        {{ props.title }}
        <span v-if="!phone && !skeleton" class="data-view-count">{{ number(total) }}</span>
      </component>
      <div class="data-view-tools">
        <slot name="actions" />
        <SortControl
          v-if="props.sortFields.length"
          :fields="props.sortFields"
          :sort="sort"
          @change="setSort"
        />
        <template v-if="props.grid">
          <Button
            v-if="phone"
            :label="
              layout === 'list' ? t('common.dataView.showGrid') : t('common.dataView.showList')
            "
            :icon="layout === 'list' ? 'grid_view' : 'view_list'"
            icon-only
            fill="text"
            severity="secondary"
            @click="setLayout(layout === 'list' ? 'grid' : 'list')"
          />
          <SelectButton
            v-else
            :model-value="layout"
            :options="layoutOptions"
            :aria-label="t('common.dataView.layout')"
            icon-only
            size="s"
            @update:model-value="setLayout"
          />
        </template>
      </div>
    </header>

    <div class="data-view-body" :data-dimmed="dimmed || undefined">
      <Transition name="data-view-fade" mode="out-in">
        <ul v-if="skeleton" :key="`skeleton-${layout}`" class="data-view-items" aria-hidden="true">
          <li
            v-for="index in skeletonCount"
            :key="index"
            class="data-view-entry data-view-skeleton"
          >
            <SkeletonShape
              v-if="layout === 'list'"
              class="data-view-skeleton-thumb"
              shape="square"
              height="var(--size-list-thumb)"
            />
            <SkeletonShape v-else shape="block" height="var(--size-card-media)" />
            <span class="data-view-skeleton-lines">
              <SkeletonShape shape="title" width="60%" />
              <SkeletonShape width="35%" />
            </span>
            <SkeletonShape v-if="layout === 'list'" class="data-view-skeleton-meta" width="15%" />
          </li>
        </ul>
        <ul
          v-else-if="shown.length"
          :key="layout"
          class="data-view-items"
          :inert="dimmed || undefined"
        >
          <li v-for="(item, index) in shown" :key="item.key" class="data-view-entry" tabindex="-1">
            <slot name="item" :item="item" :index="index" :layout="layout" />
          </li>
        </ul>
        <div v-else key="empty" class="data-view-empty">
          <slot name="empty">{{ t("common.dataView.empty") }}</slot>
        </div>
      </Transition>

      <div v-if="dimmed" class="data-view-spinner">
        <Spinner size="s" decorative immediate />
        <span>{{ spinnerLabel }}</span>
      </div>
    </div>

    <footer v-if="paging !== 'none' && !skeleton && total > 0" class="data-view-footer">
      <Paginator
        v-if="paging === 'paginator'"
        :page="page"
        :rows="props.rows"
        :total="total"
        :rows-options="[]"
        @update:page="onPaginator"
      />
      <div v-else-if="paging === 'load-more'" class="data-view-more">
        <LoadMore :shown="shown.length" :total="total" :loading="moreLoading" @load="loadMore" />
      </div>
      <template v-else>
        <div ref="sentinel" class="data-view-sentinel" aria-hidden="true" />
        <div v-if="moreLoading" class="data-view-more" role="status">
          <Spinner size="s" decorative immediate />
          <span>{{ t("common.dataView.loadingMore") }}</span>
        </div>
      </template>
    </footer>
  </section>
</template>

<style scoped lang="scss" src="./DataView.scss"></style>
