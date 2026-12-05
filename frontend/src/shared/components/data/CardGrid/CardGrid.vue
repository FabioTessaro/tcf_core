<script setup lang="ts">
// Card grid (06.02): cards at least 240 wide, 16 apart (12 on phones, one
// column). With selection: once any card is selected the grid is in
// selection mode and every card shows its control; the count is announced
// ("2 selected") and Escape clears it. On phones a long-press starts
// selection mode, then taps select. Cards go in as its children (Card with
// a value); the grid is a labelled group.
import { computed, getCurrentInstance, provide, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { announce } from "@shared/composables";

import { cardGridKey, type CardValue } from "../Card/Card.types";

import type { CardGridProps } from "./CardGrid.types";

const props = withDefaults(defineProps<CardGridProps>(), {
  select: undefined,
  modelValue: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: CardValue[] | CardValue | null];
}>();

defineSlots<{ default?: () => unknown }>();

const { t } = useI18n();
const uid = `card-grid-${getCurrentInstance()?.uid ?? 0}`;

const local = ref<CardValue[]>([]);
watch(
  () => props.modelValue,
  (value) => {
    if (value === undefined) return;
    local.value = value === null ? [] : Array.isArray(value) ? [...value] : [value as CardValue];
  },
  { immediate: true },
);

function commit(next: CardValue[]): void {
  local.value = next;
  emit("update:modelValue", props.select === "radio" ? (next[0] ?? null) : next);
  if (props.select !== "radio")
    announce(
      next.length
        ? t("common.selection.count", { count: next.length }, next.length)
        : t("common.selection.cleared"),
    );
}

const isSelected = (value: CardValue) => local.value.includes(value);

function toggle(value: CardValue): void {
  if (props.select === "radio") commit([value]);
  else if (isSelected(value)) commit(local.value.filter((item) => item !== value));
  else commit([...local.value, value]);
}

function start(value: CardValue): void {
  if (!isSelected(value)) toggle(value);
}

const mode = computed(
  () => props.select !== undefined && props.select !== "radio" && local.value.length > 0,
);

provide(cardGridKey, {
  select: computed(() => props.select),
  mode,
  isSelected,
  toggle,
  name: uid,
  start,
});

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== "Escape" || !mode.value) return;
  event.preventDefault();
  commit([]);
}

defineExpose({ clear: () => commit([]) });
</script>

<template>
  <div
    class="card-grid"
    role="group"
    :aria-label="props.label"
    :data-mode="mode || undefined"
    @keydown="onKeydown"
  >
    <slot />
  </div>
</template>

<style scoped lang="scss">
@use "@/styles/abstracts" as *;

// 240 minimum, 16 apart; one column, 12 apart on phones.
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(var(--width-tile-min), 100%), 1fr));
  gap: var(--space-4);

  @include phone {
    grid-template-columns: 1fr;
    gap: var(--space-3);
  }

  > :deep(*) {
    min-width: 0;
  }
}
</style>
