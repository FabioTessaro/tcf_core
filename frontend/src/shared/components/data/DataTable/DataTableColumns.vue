<script setup lang="ts">
// The column chooser (10.01.4): a toolbar button opening "Columns · 3 of 6",
// one list (190 wide, rows 28) to show, hide and reorder the columns: a
// drag handle, a checkbox and, for locked columns, a lock (they stay shown
// and first). Ctrl + ↑ ↓ moves the focused column. Changes apply at once;
// Reset returns to the table's own layout, Done closes. A sheet on phones
// (the popover's). Internal to DataTable.
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";

import { announce, useDragSort } from "@shared/composables";

import { Checkbox } from "../../forms/Checkbox";
import { Popover } from "../../overlays/Popover";
import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";

import type { Column } from "./table-context";

const props = defineProps<{
  /** Every column, in the current order. */
  columns: readonly Column[];
  hidden: readonly string[];
}>();

const emit = defineEmits<{
  toggle: [key: string, shown: boolean];
  move: [key: string, target: string, position: "before" | "after"];
  reset: [];
}>();

const { t } = useI18n();
const open = ref(false);
const list = ref<HTMLElement>();

const shownCount = computed(
  () =>
    props.columns.filter((column) => column.locked || !props.hidden.includes(column.key)).length,
);
const title = computed(() =>
  t("common.dataTable.columnsCount", { shown: shownCount.value, total: props.columns.length }),
);

const drag = useDragSort<string>({
  zones: () => [list.value],
  accept: (target, source) => target.key !== source && !isLocked(target.key),
  onDrop: (target, source) => {
    if (target.key && target.position !== "inside")
      emit("move", source, target.key, target.position);
  },
});

const isLocked = (key: string | undefined) =>
  !!props.columns.find((column) => column.key === key)?.locked;

function onKeydown(event: KeyboardEvent, column: Column, index: number): void {
  if (!event.ctrlKey || (event.key !== "ArrowUp" && event.key !== "ArrowDown") || column.locked)
    return;
  event.preventDefault();
  const target = props.columns[index + (event.key === "ArrowUp" ? -1 : 1)];
  if (!target || target.locked) return;
  emit("move", column.key, target.key, event.key === "ArrowUp" ? "before" : "after");
  announce(
    t("common.dataTable.columnMoved", {
      column: column.label,
      position: index + (event.key === "ArrowUp" ? 0 : 2),
    }),
  );
}
</script>

<template>
  <Popover v-model:open="open" :title="title" placement="bottom-end">
    <template #trigger="{ props: trigger }">
      <Button
        v-bind="trigger"
        :label="t('common.dataTable.columns')"
        icon="view_column"
        icon-only
        fill="text"
        severity="secondary"
        size="s"
        :tooltip="t('common.dataTable.columns')"
      />
    </template>

    <ul ref="list" class="data-table-columns" data-drop-zone="columns">
      <li
        v-for="(column, index) in props.columns"
        :key="column.key"
        class="data-table-columns-row"
        :data-drag-key="column.locked ? undefined : column.key"
        :data-drop="drag.target.value?.key === column.key ? drag.target.value.position : undefined"
        :data-dragged="drag.source.value === column.key || undefined"
        @keydown="onKeydown($event, column, index)"
      >
        <span
          class="data-table-columns-handle"
          :data-disabled="column.locked || undefined"
          aria-hidden="true"
          @pointerdown="!column.locked && drag.start($event, column.key)"
        >
          <Icon name="drag_indicator" size="s" />
        </span>
        <Checkbox
          :model-value="column.locked || !props.hidden.includes(column.key)"
          :label="column.label"
          :disabled="column.locked"
          @update:model-value="emit('toggle', column.key, !!$event)"
        />
        <Icon v-if="column.locked" class="data-table-columns-lock" name="lock" size="s" />
      </li>
    </ul>

    <template #footer="{ close }">
      <div class="data-table-columns-foot">
        <Button
          :label="t('common.dataTable.reset')"
          fill="text"
          severity="secondary"
          size="s"
          @click="emit('reset')"
        />
        <Button :label="t('common.dataTable.done')" size="s" @click="close" />
      </div>
    </template>
  </Popover>
</template>

<style scoped lang="scss" src="./DataTableColumns.scss"></style>
