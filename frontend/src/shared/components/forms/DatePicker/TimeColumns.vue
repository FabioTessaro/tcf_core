<script setup lang="ts">
// The time of the date picker (05.23): columns of hours and minutes (every
// minute by default, or in steps) and, where the locale uses a 12-hour
// clock, AM / PM; each under a short heading, a colon between hours and
// minutes. The columns scroll and snap like wheels with the chosen row in a
// band across the middle, so the first and last rows can reach it too.
// Each column is a list box with one tab stop: ↑ ↓ change it, Page Up /
// Down move 5, Home and End jump.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";

import { useFieldId, useTexts } from "@shared/composables";
import { meridiems, uses12Hours, type IsoTime } from "@shared/utils";

const props = withDefaults(defineProps<{ modelValue?: IsoTime | null; step?: number }>(), {
  modelValue: null,
  step: 1,
});

const emit = defineEmits<{ "update:modelValue": [value: IsoTime] }>();

const { t, locale } = useTexts();
const id = useFieldId("time");
const root = ref<HTMLElement>();

const twelve = computed(() => uses12Hours(locale.value));
const parts = computed(() => {
  const [hour = 0, minute = 0] = (props.modelValue ?? "00:00").split(":").map(Number);
  return { hour, minute };
});

interface Column {
  key: "hour" | "minute" | "period";
  label: string;
  /** The heading over the column ("h", "min"). */
  short: string;
  options: { value: number; text: string }[];
  chosen: number;
}

const pad = (value: number) => String(value).padStart(2, "0");

const columns = computed<Column[]>(() => {
  const { hour, minute } = parts.value;
  const hours = twelve.value
    ? Array.from({ length: 12 }, (_, index) => ({
        value: index,
        text: String(index === 0 ? 12 : index),
      }))
    : Array.from({ length: 24 }, (_, index) => ({ value: index, text: pad(index) }));
  const step = Math.max(1, Math.min(60, props.step));
  const minutes = Array.from({ length: Math.ceil(60 / step) }, (_, index) => ({
    value: index * step,
    text: pad(index * step),
  }));
  // A stored minute off the step still shows, in its place.
  if (!minutes.some((option) => option.value === minute)) {
    minutes.push({ value: minute, text: pad(minute) });
    minutes.sort((a, b) => a.value - b.value);
  }
  const list: Column[] = [
    {
      key: "hour",
      label: t("common.form.date.hours"),
      short: t("common.form.date.hoursShort"),
      options: hours,
      chosen: twelve.value ? hour % 12 : hour,
    },
    {
      key: "minute",
      label: t("common.form.date.minutes"),
      short: t("common.form.date.minutesShort"),
      options: minutes,
      chosen: minute,
    },
  ];
  if (twelve.value) {
    const [am, pm] = meridiems(locale.value);
    list.push({
      key: "period",
      label: t("common.form.date.period"),
      short: "",
      options: [
        { value: 0, text: am },
        { value: 1, text: pm },
      ],
      chosen: hour >= 12 ? 1 : 0,
    });
  }
  return list;
});

function set(key: Column["key"], value: number): void {
  let { hour, minute } = parts.value;
  if (key === "minute") minute = value;
  else if (key === "hour") hour = twelve.value ? value + (hour >= 12 ? 12 : 0) : value;
  else hour = (hour % 12) + (value === 1 ? 12 : 0);
  emit("update:modelValue", `${pad(hour)}:${pad(minute)}`);
}

function onKeydown(event: KeyboardEvent, column: Column): void {
  const index = column.options.findIndex((option) => option.value === column.chosen);
  const targets = new Map([
    ["ArrowDown", index + 1],
    ["ArrowUp", index - 1],
    ["Home", 0],
    ["End", column.options.length - 1],
    ["PageDown", index + 5],
    ["PageUp", index - 5],
  ]);
  const target = targets.get(event.key);
  if (target === undefined) return;
  event.preventDefault();
  const option = column.options.at(Math.min(column.options.length - 1, Math.max(0, target)));
  if (option) set(column.key, option.value);
}

// Scrolling a wheel picks the row that settles in the band.
const settle = new Map<string, ReturnType<typeof setTimeout>>();
function onScroll(event: Event, column: Column): void {
  const list = event.currentTarget as HTMLElement;
  clearTimeout(settle.get(column.key));
  settle.set(
    column.key,
    setTimeout(() => {
      const row = list.querySelector<HTMLElement>("li")?.offsetHeight ?? 0;
      if (!row) return;
      const option = column.options.at(Math.round(list.scrollTop / row));
      if (option && option.value !== column.chosen) set(column.key, option.value);
    }, 120),
  );
}
onBeforeUnmount(() => settle.forEach((timer) => clearTimeout(timer)));

const optionId = (column: Column, value: number) => `${id}-${column.key}-${value}`;

// The chosen row of each column into the middle band (the column itself
// scrolls, never the page).
function centre(): void {
  void nextTick(() => {
    root.value?.querySelectorAll<HTMLElement>(".time-columns-list").forEach((list) => {
      const chosen = list.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!chosen) return;
      list.scrollTop = chosen.offsetTop - (list.clientHeight - chosen.offsetHeight) / 2;
    });
  });
}

onMounted(centre);
watch(() => props.modelValue, centre);
</script>

<template>
  <div ref="root" class="time-columns">
    <template v-for="(column, columnIndex) in columns" :key="column.key">
      <span v-if="columnIndex === 1" class="time-columns-colon" aria-hidden="true">:</span>
      <div class="time-columns-column" :data-key="column.key">
        <span class="time-columns-head" aria-hidden="true">{{ column.short }}</span>
        <div class="time-columns-wheel">
          <ul
            class="time-columns-list"
            role="listbox"
            tabindex="0"
            :aria-label="column.label"
            :aria-activedescendant="optionId(column, column.chosen)"
            @keydown="onKeydown($event, column)"
            @scroll.passive="onScroll($event, column)"
          >
            <li
              v-for="option in column.options"
              :id="optionId(column, option.value)"
              :key="option.value"
              class="time-columns-option"
              role="option"
              :aria-selected="props.modelValue !== null && option.value === column.chosen"
              @click="set(column.key, option.value)"
            >
              {{ option.text }}
            </li>
          </ul>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped lang="scss" src="./TimeColumns.scss"></style>
