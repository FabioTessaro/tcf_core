<script setup lang="ts">
// The data table as cards (10.01.9): on phones, or when the table is narrow
// (see the table's `cards`). A list; each card keeps the columns that
// identify its row: the title (12 / 600, one line) and the row's one link,
// the id (mono 11, muted), the status, one key value (mono 11, right) and
// "more" for the row actions. Other columns are hidden (shown when the item
// opens). Selection: long-press a card, or "Select" in its menu; then each
// card shows its checkbox, an ink bar (40) replaces the top with the count,
// "All" and close, and the selection actions sit in a bottom bar (44+).
// Groups become sections. Internal to DataTable.
import { computed, inject, ref, watch } from "vue";
import { RouterLink } from "vue-router";

import { announce, useLongPress, useTexts } from "@shared/composables";
import { formatNumber } from "@shared/utils";
import { vRipple } from "@shared/directives";

import { SkeletonShape } from "../../feedback/SkeletonShape";
import { Checkbox } from "../../forms/Checkbox";
import { Menu, type MenuItem } from "../../overlays/Menu";
import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";

import type { DataTableKey } from "./DataTable.types";
import DataTableCell from "./DataTableCell.vue";
import { tableKey, type Column, type Row } from "./table-context";
import { cellText } from "./table-format";
import { cellValue, groupRows } from "./table-model";

const props = defineProps<{
  rows: readonly Row[];
  /** Every column (the card picks its roles). */
  columns: readonly Column[];
  loading: boolean;
  groupColumn: Column | undefined;
  emptyTitle: string;
  captionId: string;
  label: string;
  selected: ReadonlySet<DataTableKey>;
  selectionCount: number;
  total: number;
  allMatching: boolean;
}>();

const emit = defineEmits<{
  open: [row: Row];
  select: [row: Row, how: { toggle?: boolean; only?: boolean }];
  "clear-selection": [];
  "select-all": [];
}>();

defineSlots<{ "selection-actions"?(): unknown; "empty-action"?(): unknown }>();

const table = inject(tableKey);
if (!table) throw new Error("DataTableCards is internal to DataTable");

const { t, locale } = useTexts();
const number = (value: number) => formatNumber(value, locale.value);

const role = (name: Column["card"]) => props.columns.find((column) => column.card === name);
/** Without roles: the first text or id column titles the card. */
const titleColumn = computed(
  () =>
    role("title") ??
    props.columns.find((column) => !column.type || column.type === "text") ??
    props.columns[0],
);
const idColumn = computed(
  () =>
    role("id") ??
    props.columns.find((column) => column.type === "id" && column !== titleColumn.value),
);
const statusColumn = computed(
  () => role("status") ?? props.columns.find((column) => column.type === "status"),
);
const valueColumn = computed(() => role("value"));

const words = computed(() => ({ yes: t("common.dataTable.yes"), no: t("common.dataTable.no") }));
const title = (row: Row) => {
  const column = titleColumn.value;
  return column
    ? cellText(cellValue(row, column), column, row, locale.value, words.value)
    : String(row.key);
};
const multiple = computed(() => table.selectionMode() === "multiple");
/** Selection mode: on with a long-press or "Select", off when nothing is left selected. */
const selecting = ref(false);
watch(
  () => props.selected.size,
  (size) => {
    if (size > 0 && multiple.value) selecting.value = true;
    if (size === 0) selecting.value = false;
  },
  { immediate: true },
);

function enterSelection(row: Row): void {
  if (!multiple.value) return;
  selecting.value = true;
  announce(t("common.dataTable.selectionMode"));
  if (!props.selected.has(row.key)) emit("select", row, { toggle: true });
}

function leaveSelection(): void {
  selecting.value = false;
  emit("clear-selection");
}

const cardFrom = (target: EventTarget | null) =>
  (target as HTMLElement | null)?.closest<HTMLElement>("[data-card-key]")?.dataset.cardKey;
const byKey = computed(() => new Map(props.rows.map((row) => [String(row.key), row])));

const longPress = useLongPress((event) => {
  const row = byKey.value.get(cardFrom(event.target) ?? "");
  if (row) enterSelection(row);
});

function onCardClick(event: MouseEvent, row: Row): void {
  longPress.onClick(event);
  if (event.defaultPrevented || !selecting.value) return;
  // In selection mode a tap toggles the card instead of opening it.
  event.preventDefault();
  emit("select", row, { toggle: true });
}

const actionsOf = (row: Row): MenuItem[] => {
  const own = [...table.actions(row)];
  if (multiple.value && !selecting.value) {
    own.unshift({
      key: "data-table-select",
      label: t("common.dataTable.selectUnit"),
      icon: "check_box",
    });
  }
  return own;
};
function onAction(item: MenuItem, row: Row): void {
  if (item.key === "data-table-select") enterSelection(row);
  else table?.onAction(item, row);
}
const openMenu = ref<string>();

const sections = computed(() =>
  props.groupColumn
    ? groupRows(props.rows, props.groupColumn, props.columns).map((group) => ({
        key: group.key,
        label:
          cellText(
            group.value,
            props.groupColumn as Column,
            group.rows[0] as Row,
            locale.value,
            words.value,
          ) || "—",
        rows: group.rows,
      }))
    : [{ key: "", label: "", rows: props.rows }],
);
</script>

<template>
  <div class="data-table-cards" :data-selecting="selecting || undefined">
    <span :id="props.captionId" class="data-table-sr">{{ props.label }}</span>

    <Transition name="data-table-bar">
      <div
        v-if="selecting"
        class="data-table-cards-bar"
        role="toolbar"
        :aria-label="t('common.dataTable.selected', { count: props.selectionCount })"
      >
        <Button
          :label="t('common.dataTable.exitSelection')"
          icon="close"
          icon-only
          fill="text"
          size="s"
          class="data-table-cards-bar-button"
          @click="leaveSelection"
        />
        <span class="data-table-cards-bar-count" aria-live="polite">{{
          t("common.dataTable.selected", { count: props.selectionCount })
        }}</span>
        <Button
          v-if="!props.allMatching && props.selectionCount < props.total"
          :label="t('common.dataTable.selectAll', { total: props.total })"
          icon="select_all"
          icon-only
          fill="text"
          size="s"
          class="data-table-cards-bar-button"
          @click="emit('select-all')"
        />
      </div>
    </Transition>

    <ul v-if="props.loading" class="data-table-cards-list" aria-hidden="true">
      <li v-for="index in 3" :key="index" class="data-table-card">
        <SkeletonShape width="60%" />
        <SkeletonShape width="30%" />
        <SkeletonShape width="40%" />
      </li>
    </ul>

    <div v-else-if="!props.rows.length" class="data-table-empty">
      <Icon class="data-table-empty-icon" name="inbox" size="xl" />
      <p class="data-table-empty-title">{{ props.emptyTitle }}</p>
      <slot name="empty-action" />
    </div>

    <template v-else>
      <section
        v-for="section in sections"
        :key="section.key"
        class="data-table-cards-section"
        :aria-label="section.label || undefined"
      >
        <h3 v-if="section.label" class="data-table-cards-heading">
          {{ section.label }}
          <span class="data-table-group-count">{{ number(section.rows.length) }}</span>
        </h3>
        <ul
          class="data-table-cards-list"
          :aria-labelledby="section.label ? undefined : props.captionId"
        >
          <li
            v-for="row in section.rows"
            :key="String(row.key)"
            v-ripple
            class="data-table-card"
            data-entry
            :data-card-key="String(row.key)"
            :data-selected="props.selected.has(row.key) || undefined"
            :data-tone="table.rowTone(row)"
            :data-pressing="longPress.pressing.value || undefined"
            @pointerdown="longPress.onPointerdown"
            @pointermove="longPress.onPointermove"
            @pointerup="longPress.onPointerup"
            @pointercancel="longPress.onPointercancel"
            @contextmenu="longPress.onContextmenu"
            @click.capture="onCardClick($event, row)"
          >
            <Checkbox
              v-if="selecting"
              class="data-table-card-check"
              :model-value="props.selected.has(row.key)"
              :aria-label="t('common.dataTable.selectRow', { name: title(row) })"
              @update:model-value="emit('select', row, { toggle: true })"
            />
            <div class="data-table-card-body">
              <div class="data-table-card-top">
                <RouterLink
                  v-if="table.rowLink(row) && typeof table.rowLink(row) !== 'string'"
                  class="data-table-card-title"
                  :to="table.rowLink(row)!"
                  >{{ title(row) }}</RouterLink
                >
                <a
                  v-else-if="table.rowLink(row)"
                  class="data-table-card-title"
                  :href="table.rowLink(row) as string"
                  >{{ title(row) }}</a
                >
                <button
                  v-else
                  type="button"
                  class="data-table-card-title"
                  @click="!selecting && emit('open', row)"
                >
                  {{ title(row) }}
                </button>
                <Menu
                  v-if="actionsOf(row).length && !selecting"
                  :open="openMenu === String(row.key)"
                  :items="actionsOf(row)"
                  :label="t('common.dataTable.more', { name: title(row) })"
                  :subtitle="title(row)"
                  placement="bottom-end"
                  @update:open="(open) => (openMenu = open ? String(row.key) : undefined)"
                  @select="onAction($event, row)"
                >
                  <template #trigger="{ props: trigger }">
                    <Button
                      v-bind="trigger"
                      class="data-table-card-more"
                      :label="t('common.dataTable.more', { name: title(row) })"
                      icon="more_vert"
                      icon-only
                      fill="text"
                      severity="secondary"
                      size="s"
                    />
                  </template>
                </Menu>
              </div>
              <span v-if="idColumn" class="data-table-card-id">
                <DataTableCell :row="row" :column="idColumn" plain />
              </span>
              <div v-if="statusColumn || valueColumn" class="data-table-card-foot">
                <DataTableCell v-if="statusColumn" :row="row" :column="statusColumn" plain />
                <span v-if="valueColumn" class="data-table-card-value">
                  <DataTableCell :row="row" :column="valueColumn" plain />
                  <span v-if="valueColumn.unit" class="data-table-card-unit">{{
                    valueColumn.unit
                  }}</span>
                </span>
              </div>
            </div>
          </li>
        </ul>
      </section>
    </template>

    <Transition name="data-table-actions-bar">
      <div v-if="selecting && $slots['selection-actions']" class="data-table-cards-actions">
        <slot name="selection-actions" />
      </div>
    </Transition>
  </div>
</template>

<style scoped lang="scss" src="./DataTableCards.scss"></style>
