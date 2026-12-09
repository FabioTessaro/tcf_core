<script setup lang="ts">
// The tree table on phones (10.09.5). Drill-down (default): one level at a
// time, rows of 48 (the tree column as the title; the child count and the
// first two columns as the subtitle); a tap on a parent goes down a level
// (it slides in from the right, 280; back reverses; reduced motion
// cross-fades), a tap on a leaf opens it; the path is a breadcrumb panel
// (26, nav "Path", the current level aria-current), and a total row closes
// the level. While filtering: the matches from any level, each with its
// path. Inline (shallow trees): the tree as an indented list (14 per
// level). Checkboxes when selecting several (mixed parents); the row's
// actions, structure included, in its more menu. Internal to TreeTable.
import { computed, inject, ref, watch } from "vue";

import { vRipple } from "@shared/directives";

import { SkeletonShape } from "../../feedback/SkeletonShape";
import { Checkbox } from "../../forms/Checkbox";
import { Menu } from "../../overlays/Menu";
import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";
import { Spinner } from "../../primitives/Spinner";
import { tableKey, type Column, type Row } from "../DataTable/table-context";
import { cellText } from "../DataTable/table-format";
import { cellValue, sortRows } from "../DataTable/table-model";
import { engineKey } from "../DataTable/use-table";

import { canOpen, treeTotals, type ChildrenOf } from "./tree-table-model";

const props = defineProps<{
  /** The roots on screen (sorted, filtered, paged). */
  roots: readonly Row[];
  children: ChildrenOf<Row>;
  mode: "drill" | "inline";
  /** While filtering: every match. */
  matches?: readonly Row[];
  /** A row's ancestors, from the root. */
  chainOf: (row: Row) => Row[];
  totalRow: boolean;
  /** v-model:depth: how far down the drill-down is (0: the roots). */
  depth: number;
}>();

const emit = defineEmits<{
  open: [row: Row];
  load: [row: Row];
  "update:depth": [depth: number];
}>();

defineSlots<{ "empty-action"?(): unknown }>();

const engine = inject(engineKey);
const table = inject(tableKey);
if (!engine || !table?.tree) throw new Error("TreeTableDrill is internal to TreeTable");
const tree = table.tree;
const { t } = engine;

// --- The level shown ------------------------------------------------------------------------

const stack = ref<Row[]>([]);
const direction = ref<"down" | "up">("down");
watch(
  () => stack.value.length,
  (length) => emit("update:depth", length),
);
watch(
  () => props.depth,
  (depth) => {
    if (depth < stack.value.length) stack.value = stack.value.slice(0, depth);
  },
);
const current = computed(() => stack.value.at(-1));
const order = (rows: readonly Row[]) => sortRows(rows, engine.sort, engine.shown);
const waiting = computed(() => !!current.value && !props.children(current.value));
const rows = computed<readonly Row[]>(() => {
  if (props.matches) return props.matches;
  if (props.mode === "inline") return engine.dataRows;
  const at = current.value;
  return at ? order(props.children(at) ?? []) : props.roots;
});

function down(row: Row): void {
  direction.value = "down";
  if (!props.children(row)) emit("load", row);
  stack.value = [...props.chainOf(row), row];
}
function goTo(depth: number): void {
  direction.value = "up";
  stack.value = stack.value.slice(0, depth);
}

function tap(row: Row): void {
  const opens = canOpen(row, props.children);
  if (props.mode === "inline" && !props.matches) {
    if (opens) tree.toggle(row);
    else emit("open", row);
    return;
  }
  if (opens) down(row);
  else emit("open", row);
}

// --- What a row says ------------------------------------------------------------------------

const titleColumn = computed(() => engine.shown[0]);
const text = (row: Row, column: Column) => {
  const value = cellText(cellValue(row, column), column, row, engine.locale, engine.words);
  return value && column.unit ? `${value} ${column.unit}` : value;
};
const title = (row: Row) =>
  titleColumn.value ? text(row, titleColumn.value) || String(row.key) : String(row.key);
/** The subtitle's columns: those with a card role, else the next two. */
const subtitleColumns = computed(() => {
  const rest = engine.shown.slice(1);
  const roled = rest.filter((column) => column.card === "value" || column.card === "status");
  return (roled.length ? roled : rest).slice(0, 2);
});
function subtitle(row: Row): string {
  const parts: string[] = [];
  const below = props.children(row);
  if (below?.length) parts.push(t("common.treeTable.items", { count: below.length }, below.length));
  for (const column of subtitleColumns.value) {
    const value = text(row, column);
    if (value) parts.push(value);
  }
  return parts.join(" · ");
}

const multiple = computed(() => engine.selectionMode === "multiple");
const level = (row: Row) => tree.info(row)?.level ?? 1;
const open = (row: Row) => !!tree.info(row)?.expanded;
const openMenu = ref<string>();

const totals = computed(() => {
  if (!props.totalRow || props.matches) return "";
  const found = treeTotals(rows.value, props.children, engine.shown);
  return engine.shown
    .filter((column) => column.key in found)
    .map((column) => {
      const value = cellText(
        found[column.key],
        { ...column, type: "number" },
        {} as Row,
        engine.locale,
        engine.words,
      );
      return column.unit ? `${value} ${column.unit}` : value;
    })
    .join(" · ");
});
const levelKey = computed(() =>
  props.matches ? "matches" : current.value ? String(current.value.key) : "",
);
</script>

<template>
  <div class="tree-table-drill" :data-mode="props.mode">
    <nav
      v-if="props.mode === 'drill' && stack.length && !props.matches"
      class="tree-table-crumbs"
      :aria-label="t('common.treeTable.path')"
    >
      <Button
        :label="t('common.treeTable.back')"
        icon="arrow_back"
        icon-only
        fill="text"
        severity="secondary"
        size="s"
        @click="goTo(stack.length - 1)"
      />
      <ol class="tree-table-crumbs-list">
        <li>
          <button type="button" class="tree-table-crumb" @click="goTo(0)">
            {{ engine.props.label }}
          </button>
        </li>
        <li v-for="(row, index) in stack" :key="String(row.key)">
          <span
            v-if="index === stack.length - 1"
            class="tree-table-crumb"
            aria-current="location"
            >{{ title(row) }}</span
          >
          <button v-else type="button" class="tree-table-crumb" @click="goTo(index + 1)">
            {{ title(row) }}
          </button>
        </li>
      </ol>
    </nav>

    <ul v-if="engine.skeleton" class="tree-table-drill-list" aria-hidden="true">
      <li v-for="index in 3" :key="index" class="tree-table-drill-item">
        <span class="tree-table-drill-text">
          <SkeletonShape width="55%" />
          <SkeletonShape width="35%" />
        </span>
      </li>
    </ul>

    <div v-else-if="waiting" class="tree-table-drill-waiting">
      <Spinner size="s" immediate :label="t('common.tree.loading')" />
    </div>

    <div v-else-if="!rows.length" class="tree-table-drill-empty">
      <Icon class="tree-table-drill-empty-icon" name="account_tree" size="xl" />
      <p class="tree-table-drill-empty-title">{{ engine.emptyTitle }}</p>
      <slot name="empty-action" />
    </div>

    <Transition v-else :name="`tree-table-${direction}`" mode="out-in">
      <ul :key="levelKey" class="tree-table-drill-list" :aria-label="engine.props.label">
        <li
          v-for="row in rows"
          :key="String(row.key)"
          class="tree-table-drill-item"
          data-entry
          :data-selected="table.isSelected(row.key) || undefined"
          :style="
            props.mode === 'inline' && !props.matches ? { '--tree-level': level(row) } : undefined
          "
        >
          <Checkbox
            v-if="multiple"
            class="tree-table-drill-check"
            :model-value="table.isSelected(row.key)"
            :indeterminate="!table.isSelected(row.key) && tree.mixed(row)"
            :aria-label="t('common.dataTable.selectRow', { name: title(row) })"
            @update:model-value="table.selectRow(row, { toggle: true })"
          />
          <button
            v-ripple
            type="button"
            class="tree-table-drill-row"
            :aria-expanded="
              props.mode === 'inline' && !props.matches && canOpen(row, props.children)
                ? open(row)
                : undefined
            "
            @click="tap(row)"
          >
            <Icon
              v-if="props.mode === 'inline' && !props.matches && canOpen(row, props.children)"
              class="tree-table-drill-toggle"
              name="chevron_right"
              size="m"
              :data-open="open(row) || undefined"
            />
            <span class="tree-table-drill-text">
              <span v-if="props.matches && props.chainOf(row).length" class="tree-table-drill-path">
                {{ props.chainOf(row).map(title).join(" › ") }}
              </span>
              <span class="tree-table-drill-title">{{ title(row) }}</span>
              <span v-if="subtitle(row)" class="tree-table-drill-subtitle">{{
                subtitle(row)
              }}</span>
            </span>
            <Icon
              v-if="(props.mode === 'drill' || props.matches) && canOpen(row, props.children)"
              class="tree-table-drill-chevron"
              name="chevron_right"
              size="m"
            />
          </button>
          <Menu
            v-if="table.actions(row).length"
            :open="openMenu === String(row.key)"
            :items="table.actions(row)"
            :label="t('common.dataTable.more', { name: title(row) })"
            :subtitle="title(row)"
            placement="bottom-end"
            @update:open="(value) => (openMenu = value ? String(row.key) : undefined)"
            @select="table.onAction($event, row)"
          >
            <template #trigger="{ props: trigger }">
              <Button
                v-bind="trigger"
                :label="t('common.dataTable.more', { name: title(row) })"
                icon="more_vert"
                icon-only
                fill="text"
                severity="secondary"
                size="s"
              />
            </template>
          </Menu>
        </li>
      </ul>
    </Transition>

    <div v-if="totals && rows.length && !engine.skeleton" class="tree-table-drill-total">
      <span>{{ t("common.treeTable.totalShort") }}</span>
      <span class="tree-table-drill-total-value">{{ totals }}</span>
    </div>
  </div>
</template>

<style scoped lang="scss" src="./TreeTableDrill.scss"></style>
