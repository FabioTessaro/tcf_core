<script setup lang="ts">
// One record of the data table (10.01.1, 10.01.3, 10.01.6, 10.01.7): its
// utility cells (selection 38, expand 34, lock 34), the data cells, the row
// actions (two icons and "more", shown on hover or focus; ✓ ✕ while the row
// is edited), and under it the detail row (opened by the chevron) and the
// edit errors. Selected rows: accent-subtle with a 2 px accent edge; locked
// rows: muted on surface-2, read-only, the lock saying why. In a tree
// table (10.09) the row also carries its level, and the tree column its
// indent (18 per level), toggle (chevron 16, a spinner while loading) and
// icon. Internal to the tables, which own the state (the table context).
import { computed, inject, ref } from "vue";

import { useTexts } from "@shared/composables";
import { vRipple, vTooltip } from "@shared/directives";

import { Checkbox } from "../../forms/Checkbox";
import { RadioButton } from "../../forms/RadioButton";
import { ConfirmPopup } from "../../overlays/ConfirmPopup";
import { Menu, type MenuItem } from "../../overlays/Menu";
import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";
import { Spinner } from "../../primitives/Spinner";

import DataTableCell from "./DataTableCell.vue";
import DataTableEditor from "./DataTableEditor.vue";
import { tableKey, type Column, type Row } from "./table-context";
import { alignOf } from "./table-format";
import { cellValue } from "./table-model";

// Several roots (the row, its detail, its errors): attributes such as
// data-entry (load more focuses the first new row by it) go to the row.
defineOptions({ inheritAttrs: false });

const props = defineProps<{
  row: Row;
  /** Position among the data rows on screen (grid focus, ranges); -1 for pinned rows. */
  index: number;
  pinned?: boolean;
}>();

defineSlots<Record<string, (scope: Record<string, unknown>) => unknown>>();

const table = inject(tableKey);
if (!table) throw new Error("DataTableRow is internal to DataTable");

const { t } = useTexts();

const key = computed(() => props.row.key);
const name = computed(() => table.rowName(props.row));
const selected = computed(() => table.isSelected(key.value));
const expanded = computed(() => table.isExpanded(key.value));
const lockReason = computed(() => table.lockReason(props.row));
const unlocked = computed(() => table.isUnlocked(key.value));
const editingRow = computed(
  () => table.editing.value?.key === key.value && table.editMode() === "row",
);
const editingCell = (column: Column) =>
  table.editing.value?.key === key.value &&
  (table.editMode() === "row"
    ? table.canEdit(props.row, column)
    : table.editing.value.column === column.key);
const firstEditable = computed(
  () => table.columns.value.find((column) => table.canEdit(props.row, column))?.key,
);
const errors = computed(() =>
  table.editing.value?.key === key.value ? Object.entries(table.errors.value) : [],
);
const detailId = computed(() => `${table.id}-detail-${String(key.value)}`);
const errorId = computed(() => `${table.id}-error-${String(key.value)}`);

const actions = computed(() => (props.pinned ? [] : table.actions(props.row)));
/** On the row: the first two with icons; the rest under "more". */
const inline = computed(() =>
  actions.value
    .filter(
      (item) =>
        (item.kind ?? "item") === "item" &&
        item.icon &&
        !item.danger &&
        !item.items &&
        !table.menuOnly?.(item),
    )
    .slice(0, 2),
);
const more = computed(() => actions.value.filter((item) => !inline.value.includes(item)));
const moreOpen = ref(false);
const confirmOpen = ref(false);

function run(item: MenuItem): void {
  item.run?.(item);
  table?.onAction(item, props.row);
}

function onClick(event: MouseEvent): void {
  // A grid's click focuses a cell; a treegrid's also selects (10.09.1).
  if (props.pinned || (table?.grid.value && !tree) || table?.selectionMode() === "none") return;
  if ((event.target as HTMLElement).closest("a, button, input, label, [role=button]")) return;
  table?.selectRow(props.row, { toggle: event.ctrlKey || event.metaKey, range: event.shiftKey });
}

function onDblclick(event: MouseEvent): void {
  if (props.pinned || !table?.editMode()) return;
  const cell = (event.target as HTMLElement).closest<HTMLElement>("[data-column]");
  table.startEdit(props.row, table.editMode() === "cell" ? cell?.dataset.column : undefined);
}

const colOf = (column: Column) => table.columns.value.indexOf(column);

// --- The tree table's --------------------------------------------------------------------

const tree = table.tree;
const info = computed(() => (props.pinned ? undefined : tree?.info(props.row)));
const isTreeCell = (column: Column) => !!info.value && column.key === tree?.column.value;
const dragKey = computed(() =>
  !props.pinned && tree?.draggable(props.row) ? String(key.value) : undefined,
);
const drop = computed(() =>
  tree?.drop.value?.key === String(key.value) ? tree.drop.value.position : undefined,
);

function onPointerdown(event: PointerEvent): void {
  if (!dragKey.value || event.pointerType !== "mouse" || event.button > 0) return;
  const target = event.target as HTMLElement;
  if (target.closest("a, button, input, label, [role=button], .data-table-editor")) return;
  tree?.dragStart(event, props.row);
}
</script>

<template>
  <tr
    v-ripple
    v-bind="$attrs"
    class="data-table-row"
    :data-key="String(key)"
    :data-index="props.index"
    :data-selected="selected || undefined"
    :data-locked="(lockReason && !unlocked) || undefined"
    :data-unlocked="unlocked || undefined"
    :data-pinned="props.pinned || undefined"
    :data-editing="editingRow || undefined"
    :data-tone="table.rowTone(props.row)"
    :aria-selected="table.grid.value && table.selectionMode() !== 'none' ? selected : undefined"
    :aria-readonly="(table.grid.value && lockReason && !unlocked) || undefined"
    :aria-level="info?.level"
    :aria-setsize="info?.setsize"
    :aria-posinset="info?.posinset"
    :aria-expanded="info?.expandable ? info.expanded : undefined"
    :data-path-only="info?.pathOnly || undefined"
    :data-drag-key="dragKey"
    :data-draggable="dragKey !== undefined || undefined"
    :data-dragged="(dragKey && tree?.dragged.value === dragKey) || undefined"
    :data-drop="drop"
    @pointerdown="onPointerdown"
    @click="onClick"
    @dblclick="onDblclick"
  >
    <td
      v-if="table.selectionMode() !== 'none'"
      class="data-table-utility data-table-select"
      :role="table.grid.value ? 'gridcell' : undefined"
    >
      <template v-if="!props.pinned">
        <Checkbox
          v-if="table.selectionMode() === 'multiple'"
          :model-value="selected"
          :indeterminate="!selected && !!tree?.mixed(props.row)"
          :aria-label="t('common.dataTable.selectRow', { name })"
          @update:model-value="table.selectRow(props.row, { toggle: true })"
          @click.stop
        />
        <RadioButton
          v-else
          :value="String(key)"
          :model-value="selected ? String(key) : null"
          :name="`${table.id}-selection`"
          @update:model-value="table.selectRow(props.row, { only: true })"
          @click.stop
          ><span class="data-table-sr">{{
            t("common.dataTable.selectRow", { name })
          }}</span></RadioButton
        >
      </template>
    </td>

    <td
      v-if="table.expandable()"
      class="data-table-utility data-table-toggle"
      :role="table.grid.value ? 'gridcell' : undefined"
    >
      <button
        v-if="!props.pinned"
        type="button"
        class="data-table-icon-button"
        :aria-expanded="expanded"
        :aria-controls="expanded ? detailId : undefined"
        :aria-label="t('common.dataTable.details', { name })"
        @click.stop="table.toggleExpand(props.row)"
      >
        <Icon
          class="data-table-chevron"
          name="chevron_right"
          size="m"
          :data-open="expanded || undefined"
        />
      </button>
    </td>

    <td
      v-if="table.hasLocks()"
      class="data-table-utility data-table-lock"
      :role="table.grid.value ? 'gridcell' : undefined"
    >
      <template v-if="lockReason && !props.pinned">
        <button
          v-if="unlocked"
          v-tooltip="t('common.dataTable.relock')"
          type="button"
          class="data-table-icon-button"
          data-unlocked
          :aria-label="t('common.dataTable.relock')"
          @click.stop="table.relock(props.row)"
        >
          <Icon name="lock_open" size="s" />
        </button>
        <ConfirmPopup
          v-else-if="table.canUnlock(props.row)"
          v-model:open="confirmOpen"
          :message="t('common.dataTable.unlockQuestion', { name })"
          :confirm-label="t('common.dataTable.unlock')"
          icon="lock"
          @confirm="table.unlock(props.row)"
        >
          <template #trigger="{ props: trigger }">
            <button
              v-tooltip="lockReason"
              v-bind="trigger"
              type="button"
              class="data-table-icon-button"
              :aria-label="t('common.dataTable.unlockRow', { reason: lockReason })"
              @click.stop
            >
              <Icon name="lock" size="s" filled />
            </button>
          </template>
        </ConfirmPopup>
        <span
          v-else
          v-tooltip="lockReason"
          class="data-table-lock-icon"
          tabindex="0"
          role="img"
          :aria-label="t('common.dataTable.locked', { reason: lockReason })"
        >
          <Icon name="lock" size="s" filled />
        </span>
      </template>
    </td>

    <component
      :is="column.key === table.linkColumn.value && !table.grid.value ? 'th' : 'td'"
      v-for="column in table.columns.value"
      :key="column.key"
      class="data-table-cell"
      :scope="column.key === table.linkColumn.value && !table.grid.value ? 'row' : undefined"
      :role="table.grid.value ? 'gridcell' : undefined"
      :tabindex="
        table.grid.value && props.index >= 0
          ? table.isActiveCell(props.index, colOf(column))
            ? 0
            : -1
          : undefined
      "
      :aria-selected="
        table.grid.value && table.inCellRange(props.index, colOf(column)) ? true : undefined
      "
      :aria-readonly="
        table.grid.value && table.editMode() && !table.canEdit(props.row, column) ? true : undefined
      "
      :data-column="column.key"
      :data-align="alignOf(column)"
      :data-frozen="column.frozen"
      :data-edge="table.frozenEdge(column)"
      :data-active="table.isActiveCell(props.index, colOf(column)) || undefined"
      :data-range="table.cellRangeEdges(props.index, colOf(column))"
      :data-editing="editingCell(column) || undefined"
      :data-tree="isTreeCell(column) || undefined"
      :style="table.frozenStyle(column)"
      @pointerdown="table.cellPointerdown($event, props.index, colOf(column))"
      @pointerenter="table.cellPointerenter(props.index, colOf(column))"
    >
      <span
        v-if="isTreeCell(column) && info"
        class="data-table-tree"
        :style="{ '--tree-level': info.level }"
      >
        <button
          v-if="info.expandable"
          type="button"
          class="data-table-tree-toggle"
          tabindex="-1"
          :aria-label="
            t(info.expanded ? 'common.treeTable.collapse' : 'common.treeTable.expand', { name })
          "
          @click.stop="tree?.toggle(props.row)"
        >
          <Spinner v-if="info.loading" size="s" decorative immediate />
          <Icon
            v-else
            class="data-table-chevron"
            name="chevron_right"
            size="s"
            :data-open="info.expanded || undefined"
          />
        </button>
        <span v-else class="data-table-tree-toggle" aria-hidden="true" />
        <Icon v-if="info.icon" class="data-table-tree-icon" :name="info.icon" size="m" />
        <span class="data-table-tree-body">
          <DataTableEditor
            v-if="editingCell(column)"
            :column="column"
            :value="
              column.key in table.draft.value
                ? table.draft.value[column.key]
                : cellValue(props.row, column)
            "
            :error="table.errors.value[column.key]"
            :autofocus="table.editMode() === 'cell' || column.key === firstEditable"
            @update="table.setDraft(column.key, $event)"
          />
          <DataTableCell v-else :row="props.row" :column="column">
            <template v-if="$slots[`cell-${column.key}`]" #default="scope">
              <slot :name="`cell-${column.key}`" v-bind="scope" />
            </template>
          </DataTableCell>
          <span v-if="info.path" class="data-table-tree-path">{{ info.path }}</span>
        </span>
      </span>
      <DataTableEditor
        v-else-if="editingCell(column)"
        :column="column"
        :value="
          column.key in table.draft.value
            ? table.draft.value[column.key]
            : cellValue(props.row, column)
        "
        :error="table.errors.value[column.key]"
        :autofocus="table.editMode() === 'cell' || column.key === firstEditable"
        @update="table.setDraft(column.key, $event)"
      />
      <DataTableCell v-else :row="props.row" :column="column">
        <template v-if="$slots[`cell-${column.key}`]" #default="scope">
          <slot :name="`cell-${column.key}`" v-bind="scope" />
        </template>
      </DataTableCell>
    </component>

    <td
      v-if="table.hasActions() || table.editMode() === 'row'"
      class="data-table-utility data-table-actions"
      :role="table.grid.value ? 'gridcell' : undefined"
    >
      <span v-if="editingRow" class="data-table-actions-inner" data-shown>
        <Button
          :label="t('common.dataTable.save')"
          icon="check"
          icon-only
          fill="text"
          size="s"
          @click.stop="table.saveEdit()"
        />
        <Button
          :label="t('common.dataTable.cancel')"
          icon="close"
          icon-only
          fill="text"
          severity="secondary"
          size="s"
          @click.stop="table.cancelEdit()"
        />
      </span>
      <span
        v-else-if="actions.length"
        class="data-table-actions-inner"
        :data-shown="moreOpen || undefined"
      >
        <Button
          v-for="item in inline"
          :key="item.key ?? item.label"
          :label="item.label ?? ''"
          :icon="item.icon"
          icon-only
          fill="text"
          severity="secondary"
          size="s"
          :disabled="item.disabled"
          :tooltip="item.label"
          @click.stop="run(item)"
        />
        <Menu
          v-if="more.length"
          v-model:open="moreOpen"
          :items="more"
          :label="t('common.dataTable.more', { name })"
          :subtitle="name"
          placement="bottom-end"
          @select="table.onAction($event, props.row)"
        >
          <template #trigger="{ props: trigger }">
            <Button
              v-bind="trigger"
              :label="t('common.dataTable.more', { name })"
              icon="more_vert"
              icon-only
              fill="text"
              severity="secondary"
              size="s"
              @click.stop
            />
          </template>
        </Menu>
      </span>
    </td>
  </tr>

  <tr
    v-if="expanded && !props.pinned"
    :id="detailId"
    class="data-table-detail"
    :data-key="String(key)"
  >
    <td :colspan="table.span.value" :role="table.grid.value ? 'gridcell' : undefined">
      <div class="data-table-detail-inner">
        <slot name="detail" :row="props.row" />
      </div>
    </td>
  </tr>

  <tr v-if="errors.length" :id="errorId" class="data-table-errors">
    <td :colspan="table.span.value" :role="table.grid.value ? 'gridcell' : undefined">
      <p v-for="[column, message] in errors" :key="column" class="data-table-error" role="alert">
        <Icon name="error" size="s" filled />{{ message }}
      </p>
    </td>
  </tr>
</template>

<style scoped lang="scss" src="./DataTableRow.scss"></style>
