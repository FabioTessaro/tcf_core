<script setup lang="ts">
// The data view's sort control (10.02.2): one field and a direction. On
// desktop a 28 tall control shows the choice ("Sort Updated ↓ ⌄") and opens
// a popover; on phones an icon button opens the same choices in a sheet
// (Popover turns into one). Two radio groups, "Sort by" and "Order", whose
// direction words come from the field ("Newest first"). Arrows move and
// pick (radio pattern); the popover stays open until dismissed. Internal to
// DataView.
import { computed, nextTick, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { usePhone, useRovingFocus } from "@shared/composables";
import { vRipple } from "@shared/directives";

import { Popover } from "../../overlays/Popover";
import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";

import type { DataViewSort, DataViewSortField, SortOrder } from "./DataView.types";

const props = defineProps<{
  fields: readonly DataViewSortField[];
  sort: DataViewSort | undefined;
}>();

const emit = defineEmits<{ change: [sort: DataViewSort] }>();

const { t } = useI18n();
const phone = usePhone();
const open = ref(false);

const field = computed(() => props.fields.find((item) => item.value === props.sort?.field));
const orders = computed(() =>
  (["desc", "asc"] as const).map((order) => ({
    order,
    icon: order === "asc" ? ("arrow_upward" as const) : ("arrow_downward" as const),
    label: orderLabel(field.value, order),
  })),
);

function orderLabel(of: DataViewSortField | undefined, order: SortOrder): string {
  if (order === "asc") return of?.asc ?? t("common.dataView.ascending");
  return of?.desc ?? t("common.dataView.descending");
}

const label = computed(() =>
  field.value && props.sort
    ? t("common.dataView.sortLabel", {
        field: field.value.label,
        order: orderLabel(field.value, props.sort.order),
      })
    : t("common.dataView.sort"),
);

function pickField(value: string): void {
  if (value === props.sort?.field) return;
  const next = props.fields.find((item) => item.value === value);
  emit("change", { field: value, order: next?.order ?? "asc" });
}

function pickOrder(order: SortOrder): void {
  if (!props.sort || order === props.sort.order) return;
  emit("change", { field: props.sort.field, order });
}

// Radio groups: one tab stop each; arrows move and pick.
const fieldGroup = ref<HTMLElement>();
const orderGroup = ref<HTMLElement>();
const fieldRoving = useRovingFocus(fieldGroup, {
  selector: "[role=radio]",
  orientation: "vertical",
  onMove: (item) => pickField(item.dataset.value ?? ""),
});
const orderRoving = useRovingFocus(orderGroup, {
  selector: "[role=radio]",
  orientation: "vertical",
  onMove: (item) => pickOrder(item.dataset.value as SortOrder),
});

function syncStops(): void {
  fieldRoving.sync(
    fieldGroup.value?.querySelector<HTMLElement>("[aria-checked=true]") ?? undefined,
  );
  orderRoving.sync(
    orderGroup.value?.querySelector<HTMLElement>("[aria-checked=true]") ?? undefined,
  );
}
watch(open, (value) => value && nextTick(syncStops));
watch(
  () => props.sort,
  () => nextTick(syncStops),
);

const initialFocus = () => fieldGroup.value?.querySelector<HTMLElement>("[aria-checked=true]");
</script>

<template>
  <Popover
    v-model:open="open"
    :title="phone ? t('common.dataView.sort') : undefined"
    :label="t('common.dataView.sort')"
    :initial-focus="initialFocus"
  >
    <template #trigger="{ props: trigger }">
      <Button
        v-if="phone"
        v-bind="trigger"
        :label="label"
        icon="swap_vert"
        icon-only
        fill="text"
        severity="secondary"
      />
      <button
        v-else
        v-bind="trigger"
        type="button"
        class="data-view-sort-trigger"
        :aria-label="label"
      >
        <span class="data-view-sort-word">{{ t("common.dataView.sort") }}</span>
        <span class="data-view-sort-field">{{ field?.label }}</span>
        <Icon
          v-if="props.sort"
          class="data-view-sort-order"
          :name="props.sort.order === 'asc' ? 'arrow_upward' : 'arrow_downward'"
          size="s"
        />
        <Icon class="data-view-sort-chevron" name="expand_more" size="s" />
      </button>
    </template>

    <div class="data-view-sort-menu">
      <div
        ref="fieldGroup"
        class="data-view-sort-group"
        role="radiogroup"
        :aria-label="t('common.dataView.sortBy')"
        @keydown="fieldRoving.onKeydown"
        @focusin="fieldRoving.onFocusin"
      >
        <button
          v-for="item in props.fields"
          :key="item.value"
          v-ripple
          type="button"
          class="data-view-sort-option"
          role="radio"
          :data-value="item.value"
          :aria-checked="item.value === props.sort?.field"
          tabindex="-1"
          @click="pickField(item.value)"
        >
          {{ item.label }}
        </button>
      </div>
      <div
        ref="orderGroup"
        class="data-view-sort-group"
        role="radiogroup"
        :aria-label="t('common.dataView.order')"
        @keydown="orderRoving.onKeydown"
        @focusin="orderRoving.onFocusin"
      >
        <button
          v-for="item in orders"
          :key="item.order"
          v-ripple
          type="button"
          class="data-view-sort-option"
          role="radio"
          :data-value="item.order"
          :aria-checked="item.order === props.sort?.order"
          :disabled="!props.sort"
          tabindex="-1"
          @click="pickOrder(item.order)"
        >
          <Icon :name="item.icon" size="s" />
          {{ item.label }}
        </button>
      </div>
    </div>
  </Popover>
</template>

<style scoped lang="scss" src="./DataViewSort.scss"></style>
