<script setup lang="ts">
// Paginator (10.05): moves through pages of results and always says where
// you are and how many there are. Full by default: the range, rows per page
// (10 · 20 · 50 · 100), and a window of page buttons around the current one
// (5, configurable) with first and last kept and gaps folded into "…";
// the current page is accent, slanted 10° on both sides. Optional: simple
// (Previous, Next), jump to page, the filter count ("36 of 240 match ·
// Clear"), the selection across pages ("20 selected · Select all 240"),
// compact ("Page 3 of 12"). Changing rows per page keeps the first visible
// row. On phones always compact; "Page n of m" is a button that opens a
// sheet to go to a page, and rows per page are fixed by the list.
// nav "Pagination"; the current page has aria-current="page".
import { computed, ref, watch } from "vue";

import { usePhone, useTexts } from "@shared/composables";
import { vRipple } from "@shared/directives";
import { formatNumber } from "@shared/utils";

import { InputNumber } from "../../forms/InputNumber";
import { Select } from "../../forms/Select";
import { BottomSheet } from "../../overlays/BottomSheet";
import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";

import { pageKeepingRow, pageWindow } from "./page-window";
import type { PaginatorProps } from "./Paginator.types";

const props = withDefaults(defineProps<PaginatorProps>(), {
  variant: "full",
  window: 5,
  rowsOptions: () => [10, 20, 50, 100],
  jump: false,
  totalAll: undefined,
  selected: undefined,
  itemsLabel: undefined,
});

const emit = defineEmits<{
  "update:page": [page: number];
  "update:rows": [rows: number];
  /** The page or the rows per page changed: the list scrolls back to its top. */
  change: [state: { page: number; rows: number }];
  "clear-filters": [];
  "select-all": [];
  "clear-selection": [];
}>();

const { t, locale } = useTexts(() => props.texts);

/**
 * A message whose placeholders the template draws in their own style (the
 * numbers): its text parts and placeholder names, overrides included.
 */
function segments(key: string, names: readonly string[]): { text?: string; slot?: string }[] {
  const mark = "\u0000";
  const marked = Object.fromEntries(names.map((name) => [name, `${mark}${name}${mark}`]));
  return t(key, marked)
    .split(mark)
    .map((part, index) => (index % 2 ? { slot: part } : { text: part }))
    .filter((part) => part.slot !== undefined || part.text);
}
const phone = usePhone();

const count = computed(() => Math.max(1, Math.ceil(props.total / Math.max(1, props.rows))));
const current = computed(() => Math.min(Math.max(1, props.page), count.value));
const from = computed(() => (props.total ? (current.value - 1) * props.rows + 1 : 0));
const to = computed(() => Math.min(props.total, current.value * props.rows));
const variant = computed(() => (phone.value ? "compact" : props.variant));
const items = computed(() => pageWindow(current.value, count.value, props.window));
const number = (value: number) => formatNumber(value, locale.value);

const filtered = computed(() => props.totalAll !== undefined);
const selecting = computed(() => props.selected !== undefined && props.selected > 0);

function go(page: number): void {
  const next = Math.min(Math.max(1, Math.round(page)), count.value);
  if (next === current.value) return;
  emit("update:page", next);
  emit("change", { page: next, rows: props.rows });
}

function setRows(value: unknown): void {
  const rows = Number(value);
  if (!rows || rows === props.rows) return;
  const page = pageKeepingRow(current.value, props.rows, rows);
  emit("update:rows", rows);
  emit("update:page", page);
  emit("change", { page, rows });
}

const rowsChoices = computed(() =>
  props.rowsOptions.map((value) => ({ value, label: String(value) })),
);

// Jump to page: a field on desktop, a sheet from the label on phones.
const target = ref<number | null>(current.value);
watch(current, (value) => (target.value = value));
const sheetOpen = ref(false);

function jumpTo(): void {
  if (target.value !== null) go(target.value);
  target.value = current.value;
  sheetOpen.value = false;
}

const rangeLabel = computed(() =>
  t("common.paginator.range", {
    from: number(from.value),
    to: number(to.value),
    total: number(props.total),
  }),
);
const navLabel = computed(() =>
  props.itemsLabel
    ? `${t("common.paginator.label")} · ${props.itemsLabel} ${rangeLabel.value}`
    : t("common.paginator.label"),
);
</script>

<template>
  <nav class="paginator" :aria-label="navLabel" :data-variant="variant">
    <div class="paginator-start">
      <template v-if="selecting">
        <button
          type="button"
          class="paginator-mixed"
          :aria-label="t('common.selection.clear')"
          @click="emit('clear-selection')"
        >
          <Icon name="remove" size="s" />
        </button>
        <span class="paginator-selected">{{
          t("common.selection.count", { count: number(props.selected ?? 0) }, props.selected ?? 0)
        }}</span>
        <button
          v-if="(props.selected ?? 0) < props.total"
          type="button"
          class="paginator-link"
          @click="emit('select-all')"
        >
          {{ t("common.paginator.selectAll", { total: number(props.total) }) }}
        </button>
      </template>
      <template v-else-if="filtered">
        <Icon class="paginator-filter-icon" name="filter_alt" size="s" filled />
        <span class="paginator-range">
          <template
            v-for="(part, index) in segments('common.paginator.matches', ['count', 'total'])"
            :key="index"
          >
            <span v-if="part.slot" class="paginator-number">{{
              part.slot === "count" ? number(props.total) : number(props.totalAll ?? 0)
            }}</span>
            <template v-else>{{ part.text }}</template>
          </template>
        </span>
        <button type="button" class="paginator-link" @click="emit('clear-filters')">
          {{ t("common.paginator.clearFilters") }}
        </button>
      </template>
      <span v-else-if="variant !== 'compact'" class="paginator-range">{{ rangeLabel }}</span>
    </div>

    <div class="paginator-end">
      <label
        v-if="variant === 'full' && props.rowsOptions.length && !selecting && !props.jump"
        class="paginator-rows"
      >
        <span aria-hidden="true">{{ t("common.paginator.rows") }}</span>
        <Select
          :model-value="props.rows"
          :options="rowsChoices"
          :aria-label="t('common.paginator.rowsLabel')"
          size="s"
          filter="none"
          :fluid="false"
          @update:model-value="setRows"
        />
      </label>

      <form
        v-if="props.jump && variant !== 'compact'"
        class="paginator-jump"
        @submit.prevent="jumpTo"
      >
        <span aria-hidden="true">{{ t("common.paginator.goTo") }}</span>
        <InputNumber
          v-model="target"
          :aria-label="t('common.paginator.goToLabel', { count: number(count) })"
          :min="1"
          :max="count"
          :grouping="false"
          size="s"
          :chars="4"
          stepper="none"
          :fluid="false"
          @change="jumpTo"
        />
        <span aria-hidden="true"
          >{{ t("common.paginator.of") }}
          <span class="paginator-number">{{ number(count) }}</span></span
        >
      </form>

      <template v-if="variant === 'simple'">
        <Button
          :label="t('common.paginator.previousText')"
          icon="chevron_left"
          fill="outlined"
          severity="secondary"
          size="s"
          :disabled="current === 1"
          @click="go(current - 1)"
        />
        <Button
          :label="t('common.paginator.nextText')"
          icon="chevron_right"
          icon-position="end"
          fill="outlined"
          severity="secondary"
          size="s"
          :disabled="current === count"
          @click="go(current + 1)"
        />
      </template>

      <template v-else>
        <button
          v-if="variant === 'full'"
          v-ripple
          type="button"
          class="paginator-step"
          :aria-label="t('common.paginator.first')"
          :disabled="current === 1"
          @click="go(1)"
        >
          <Icon name="first_page" size="m" />
        </button>
        <button
          v-ripple
          type="button"
          class="paginator-step"
          :aria-label="t('common.paginator.previous')"
          :disabled="current === 1"
          @click="go(current - 1)"
        >
          <Icon name="chevron_left" size="m" />
        </button>

        <ul v-if="variant === 'full' && !props.jump" class="paginator-pages">
          <li v-for="item in items" :key="item">
            <span v-if="typeof item === 'string'" class="paginator-gap" aria-hidden="true">…</span>
            <button
              v-else
              v-ripple
              type="button"
              class="paginator-page"
              :aria-label="t('common.paginator.page', { page: number(item) })"
              :aria-current="item === current ? 'page' : undefined"
              @click="go(item)"
            >
              {{ number(item) }}
            </button>
          </li>
        </ul>

        <component
          :is="phone ? 'button' : 'span'"
          v-else-if="variant === 'compact'"
          :type="phone ? 'button' : undefined"
          class="paginator-compact"
          :aria-label="
            phone
              ? t('common.paginator.pageOfGo', { page: number(current), count: number(count) })
              : undefined
          "
          @click="phone ? (sheetOpen = true) : undefined"
        >
          <template
            v-for="(part, index) in segments('common.paginator.pageOf', ['page', 'count'])"
            :key="index"
          >
            <strong v-if="part.slot === 'page'" class="paginator-number">{{
              number(current)
            }}</strong>
            <span v-else-if="part.slot" class="paginator-number">{{ number(count) }}</span>
            <template v-else>{{ part.text }}</template>
          </template>
        </component>

        <button
          v-ripple
          type="button"
          class="paginator-step"
          :aria-label="t('common.paginator.next')"
          :disabled="current === count"
          @click="go(current + 1)"
        >
          <Icon name="chevron_right" size="m" />
        </button>
        <button
          v-if="variant === 'full'"
          v-ripple
          type="button"
          class="paginator-step"
          :aria-label="t('common.paginator.last')"
          :disabled="current === count"
          @click="go(count)"
        >
          <Icon name="last_page" size="m" />
        </button>
      </template>
    </div>

    <BottomSheet
      v-if="phone"
      v-model:open="sheetOpen"
      :title="t('common.paginator.goToTitle')"
      closable
    >
      <form class="paginator-sheet" @submit.prevent="jumpTo">
        <InputNumber
          v-model="target"
          :aria-label="t('common.paginator.goToLabel', { count: number(count) })"
          :min="1"
          :max="count"
          :grouping="false"
          stepper="side"
        />
        <Button :label="t('common.paginator.goToAction')" type="submit" full-width />
      </form>
    </BottomSheet>
  </nav>
</template>

<style scoped lang="scss" src="./Paginator.scss"></style>
