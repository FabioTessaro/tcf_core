<script setup lang="ts">
// Sort & filter on phones (10.01.9): one bottom sheet (280, slide up) with
// the sort choices (one at a time: "Updated · newest first"), then the
// filters: the active ones as removable chips and every filterable column
// opening its filter. Nothing applies until "Show 36" (the matches the
// draft would give); Clear empties the draft. Internal to DataTable.
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { useFieldId } from "@shared/composables";

import { RadioButton } from "../../forms/RadioButton";
import { BottomSheet } from "../../overlays/BottomSheet";
import { Button } from "../../primitives/Button";
import { Chip } from "../../primitives/Chip";
import { Icon } from "../../primitives/Icon";

import type { ColumnFilter, DataTableFilters, DataTableSort } from "./DataTable.types";
import DataTableFilter from "./DataTableFilter.vue";
import type { Column } from "./table-context";
import { filterTypeOf, isActive, type ValueCount } from "./table-model";

const props = defineProps<{
  open: boolean;
  columns: readonly Column[];
  sort: readonly DataTableSort[];
  filters: DataTableFilters;
  /** The matches a draft would give (client mode), or undefined. */
  countFor: (filters: DataTableFilters) => number | undefined;
  countsFor: (column: Column) => readonly (ValueCount & { label: string })[];
  /** "Status: Released" for a chip. */
  describe: (column: Column, filter: ColumnFilter) => string;
}>();

const emit = defineEmits<{
  "update:open": [open: boolean];
  apply: [next: { sort: DataTableSort[]; filters: DataTableFilters }];
}>();

const { t } = useI18n();
const id = useFieldId("data-table-sheet");

const draftSort = ref<string>("");
const draft = ref<DataTableFilters>({});
const expanded = ref<string>();

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    const first = props.sort[0];
    draftSort.value = first ? `${first.field}:${first.order}` : "";
    draft.value = { ...props.filters };
    expanded.value = undefined;
  },
  { immediate: true },
);

const orderWords = (column: Column) => {
  const kind = column.type === "number" ? "number" : column.type === "date" ? "date" : "text";
  return { asc: t(`common.dataTable.${kind}Asc`), desc: t(`common.dataTable.${kind}Desc`) };
};

const sortOptions = computed(() =>
  props.columns
    .filter((column) => column.sortable)
    .flatMap((column) => {
      const words = orderWords(column);
      return (["asc", "desc"] as const).map((order) => ({
        value: `${column.key}:${order}`,
        label: t("common.dataTable.sortOption", {
          column: column.label,
          order: order === "asc" ? words.asc : words.desc,
        }),
      }));
    }),
);

const filterable = computed(() => props.columns.filter((column) => filterTypeOf(column)));
const chips = computed(() =>
  filterable.value
    .filter((column) => isActive(draft.value[column.key]))
    .map((column) => ({
      key: column.key,
      label: t("common.dataTable.chip", {
        column: column.label,
        value: props.describe(column, draft.value[column.key] as ColumnFilter),
      }),
    })),
);

function setFilter(key: string, filter: ColumnFilter | undefined): void {
  const rest = Object.entries(draft.value).filter(([column]) => column !== key);
  draft.value = Object.fromEntries(filter ? [...rest, [key, filter]] : rest);
}

const count = computed(() => props.countFor(draft.value));

function clear(): void {
  draftSort.value = "";
  draft.value = {};
}

function show(): void {
  const [field, order] = draftSort.value.split(":");
  emit("apply", {
    sort: field ? [{ field, order: order === "desc" ? "desc" : "asc" }] : [],
    filters: draft.value,
  });
}
</script>

<template>
  <BottomSheet
    :open="props.open"
    :title="t('common.dataTable.sortAndFilter')"
    @update:open="emit('update:open', $event)"
  >
    <div class="data-table-sheet">
      <section v-if="sortOptions.length" class="data-table-sheet-section">
        <h3 :id="`${id}-sort`" class="data-table-sheet-heading">
          {{ t("common.dataTable.sort") }}
        </h3>
        <div role="radiogroup" class="data-table-sheet-sort" :aria-labelledby="`${id}-sort`">
          <RadioButton
            v-for="option in sortOptions"
            :key="option.value"
            v-model="draftSort"
            :value="option.value"
            :label="option.label"
            :name="`${id}-sort-option`"
          />
        </div>
      </section>

      <section v-if="filterable.length" class="data-table-sheet-section">
        <h3 class="data-table-sheet-heading">{{ t("common.dataTable.filter") }}</h3>
        <ul
          v-if="chips.length"
          class="data-table-sheet-chips"
          :aria-label="t('common.dataTable.activeFilters')"
        >
          <li v-for="chip in chips" :key="chip.key">
            <Chip :label="chip.label" removable @remove="setFilter(chip.key, undefined)" />
          </li>
        </ul>
        <div v-for="column in filterable" :key="column.key" class="data-table-sheet-filter">
          <button
            type="button"
            class="data-table-sheet-toggle"
            :aria-expanded="expanded === column.key"
            :aria-controls="`${id}-filter-${column.key}`"
            @click="expanded = expanded === column.key ? undefined : column.key"
          >
            <span>{{ column.label }}</span>
            <Icon
              v-if="isActive(draft[column.key])"
              class="data-table-sheet-active"
              name="filter_alt"
              size="s"
              filled
            />
            <Icon
              class="data-table-chevron"
              name="chevron_right"
              size="m"
              :data-open="expanded === column.key || undefined"
            />
          </button>
          <div
            v-if="expanded === column.key"
            :id="`${id}-filter-${column.key}`"
            class="data-table-sheet-body"
          >
            <DataTableFilter
              :column="column"
              :type="filterTypeOf(column) ?? 'values'"
              :filter="draft[column.key]"
              :counts="props.countsFor(column)"
              :groupable="false"
              :grouped="false"
              live
              @apply="setFilter(column.key, $event)"
            />
          </div>
        </div>
      </section>
    </div>

    <template #footer>
      <div class="data-table-sheet-foot">
        <Button
          :label="t('common.dataTable.clear')"
          fill="outlined"
          severity="secondary"
          @click="clear"
        />
        <Button
          :label="
            count === undefined
              ? t('common.dataTable.showResults')
              : t('common.dataTable.show', { count })
          "
          @click="show"
        />
      </div>
    </template>
  </BottomSheet>
</template>

<style scoped lang="scss" src="./DataTableSheet.scss"></style>
