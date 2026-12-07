<script setup lang="ts">
// Meter group (03.11): parts of one total in a single bar, with a legend
// that names and measures each part (mass and cost breakdowns, capacity,
// how a batch of tests ended). The bar is 8 (compact 4); segments are 2
// apart in the surface colour, the unfilled rest a lighter track. Colours
// run accent 100 · 60 · 30, then ink 80 · 40; colour is never the meaning.
// Six parts at most (four on phones): smaller ones join "Other". Hovering
// a segment highlights its legend entry and shows its value in a tooltip;
// on phones the legend wraps and tapping an entry shows its share.
// Vertical: one column per item. Values change in 200.
//
// The bar is drawing only (aria-hidden); the legend is a list with the
// same numbers, always visible.
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";

import { usePhone } from "@shared/composables";
import { vTooltip } from "@shared/directives";
import { formatNumber } from "@shared/utils";

import type { MeterGroupProps, MeterPart } from "./MeterGroup.types";

const props = withDefaults(defineProps<MeterGroupProps>(), {
  label: undefined,
  max: undefined,
  unit: undefined,
  decimals: undefined,
  compact: false,
  showTotal: true,
  columns: undefined,
});

const { t, locale } = useI18n();
const phone = usePhone();

const palette = [
  "var(--color-accent)",
  "color-mix(in srgb, var(--color-accent) 60%, var(--color-surface))",
  "color-mix(in srgb, var(--color-accent) 30%, var(--color-surface))",
  "color-mix(in srgb, var(--color-ink) 80%, var(--color-surface))",
  "color-mix(in srgb, var(--color-ink) 40%, var(--color-surface))",
  "var(--color-line-strong)",
];

interface Shown extends MeterPart {
  color: string;
  /** Indices of the parts it stands for (Other: several). */
  members: number[];
}

const limit = computed(() => (phone.value ? 4 : 6));

/** The parts drawn: past the limit the rest join "Other". */
const shown = computed<Shown[]>(() => {
  const all = props.parts.map((part, index) => ({ ...part, index }));
  const keep = all.length > limit.value ? all.slice(0, limit.value - 1) : all;
  const rest = all.slice(keep.length);
  const result: Shown[] = keep.map((part, index) => ({
    label: part.label,
    value: part.value,
    color: part.color ?? palette.at(index) ?? palette[0] ?? "",
    members: [part.index],
  }));
  if (rest.length) {
    result.push({
      label: t("common.meter.other"),
      value: rest.reduce((sum, part) => sum + part.value, 0),
      color: "var(--color-line-strong)",
      members: rest.map((part) => part.index),
    });
  }
  return result;
});

const sum = computed(() => props.parts.reduce((total, part) => total + Math.max(0, part.value), 0));
const whole = computed(() => Math.max(props.max ?? sum.value, sum.value, 0));

const number = (value: number) =>
  formatNumber(value, locale.value, {
    minFractionDigits: props.decimals,
    maxFractionDigits: props.decimals ?? 2,
  });
const withUnit = (value: number) => (props.unit ? `${number(value)} ${props.unit}` : number(value));
const share = (value: number, of = whole.value) => (of ? Math.round((value / of) * 100) : 0);

const totalText = computed(() =>
  props.max === undefined
    ? withUnit(sum.value)
    : t("common.meter.ofMax", { value: number(sum.value), max: withUnit(props.max) }),
);

const hovered = ref(-1);
const tapped = ref(-1);

function tip(part: Shown): string {
  return t("common.meter.tooltip", {
    label: part.label,
    value: withUnit(part.value),
    share: share(part.value),
  });
}

// --- Vertical: one column per item ------------------------------------------------------

const columnMax = computed(() =>
  Math.max(
    1,
    props.max ?? 0,
    ...(props.columns ?? []).map((column) => column.values.reduce((a, b) => a + b, 0)),
  ),
);
const columnParts = (values: readonly number[]) =>
  shown.value.map((part) => ({
    ...part,
    value: part.members.reduce((total, index) => total + (values.at(index) ?? 0), 0),
  }));
</script>

<template>
  <figure
    class="meter-group"
    :data-compact="props.compact || undefined"
    :data-vertical="props.columns ? '' : undefined"
  >
    <figcaption v-if="props.label || props.showTotal" class="meter-group-head">
      <span v-if="props.label" class="meter-group-label">{{ props.label }}</span>
      <span v-if="props.showTotal && !props.columns" class="meter-group-total">{{
        totalText
      }}</span>
    </figcaption>

    <div v-if="!props.columns" class="meter-group-bar" aria-hidden="true">
      <span
        v-for="(part, index) in shown"
        :key="part.label"
        v-tooltip="phone ? undefined : tip(part)"
        class="meter-group-segment"
        :data-active="hovered === index || undefined"
        :style="{ flexGrow: part.value, flexBasis: 0, background: part.color }"
        @pointerenter="hovered = index"
        @pointerleave="hovered = -1"
      />
      <span
        v-if="whole > sum"
        class="meter-group-rest"
        :style="{ flexGrow: whole - sum, flexBasis: 0 }"
      />
    </div>

    <div v-else class="meter-group-columns">
      <div v-for="column in props.columns" :key="column.label" class="meter-group-column">
        <div class="meter-group-stack" aria-hidden="true">
          <span
            v-for="(part, index) in columnParts(column.values)"
            :key="part.label"
            v-tooltip="phone ? undefined : `${column.label} · ${tip(part)}`"
            class="meter-group-segment"
            :data-active="hovered === index || undefined"
            :style="{ height: `${(part.value / columnMax) * 100}%`, background: part.color }"
            @pointerenter="hovered = index"
            @pointerleave="hovered = -1"
          />
        </div>
        <span class="meter-group-column-label">{{ column.label }}</span>
        <ul class="meter-group-sr">
          <li v-for="part in columnParts(column.values)" :key="part.label">
            {{ part.label }} {{ withUnit(part.value) }}
          </li>
        </ul>
      </div>
    </div>

    <ul class="meter-group-legend">
      <li
        v-for="(part, index) in shown"
        :key="part.label"
        class="meter-group-entry"
        :data-active="hovered === index || undefined"
      >
        <component
          :is="phone ? 'button' : 'span'"
          :type="phone ? 'button' : undefined"
          class="meter-group-entry-body"
          :aria-expanded="phone ? tapped === index : undefined"
          @click="phone ? (tapped = tapped === index ? -1 : index) : undefined"
        >
          <span class="meter-group-swatch" :style="{ background: part.color }" aria-hidden="true" />
          <span class="meter-group-entry-label">{{ part.label }}</span>
          <span v-if="!props.columns" class="meter-group-value">{{ withUnit(part.value) }}</span>
          <span
            v-if="!props.columns"
            class="meter-group-share"
            :data-visible="(phone && tapped === index) || undefined"
          >
            {{ t("common.meter.share", { share: share(part.value) }) }}
          </span>
        </component>
      </li>
    </ul>
  </figure>
</template>

<style scoped lang="scss" src="./MeterGroup.scss"></style>
