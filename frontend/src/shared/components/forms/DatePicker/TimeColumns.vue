<script setup lang="ts">
// The time of the date picker (05.23): columns of hours and minutes (in
// steps, 15 by default) and, where the locale uses a 12-hour clock, AM / PM.
// Each column is a list box with one tab stop: ↑ ↓ change it, Home and End
// jump; the chosen row stays centred. On phones the columns scroll and snap
// like wheels.
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { useFieldId } from "@shared/composables";
import { meridiems, uses12Hours, type IsoTime } from "@shared/utils";

const props = withDefaults(defineProps<{ modelValue?: IsoTime | null; step?: number }>(), {
  modelValue: null,
  step: 15,
});

const emit = defineEmits<{ "update:modelValue": [value: IsoTime] }>();

const { t, locale } = useI18n();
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
      options: hours,
      chosen: twelve.value ? hour % 12 : hour,
    },
    { key: "minute", label: t("common.form.date.minutes"), options: minutes, chosen: minute },
  ];
  if (twelve.value) {
    const [am, pm] = meridiems(locale.value);
    list.push({
      key: "period",
      label: t("common.form.date.period"),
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
    ["PageDown", index + 4],
    ["PageUp", index - 4],
  ]);
  const target = targets.get(event.key);
  if (target === undefined) return;
  event.preventDefault();
  const option = column.options.at(Math.min(column.options.length - 1, Math.max(0, target)));
  if (option) set(column.key, option.value);
}

const optionId = (column: Column, value: number) => `${id}-${column.key}-${value}`;

function centre(): void {
  void nextTick(() => {
    root.value
      ?.querySelectorAll<HTMLElement>('[aria-selected="true"]')
      .forEach((option) => option.scrollIntoView({ block: "center" }));
  });
}

onMounted(centre);
watch(() => props.modelValue, centre);
</script>

<template>
  <div ref="root" class="time-columns">
    <ul
      v-for="column in columns"
      :key="column.key"
      class="time-columns-column"
      role="listbox"
      tabindex="0"
      :aria-label="column.label"
      :aria-activedescendant="optionId(column, column.chosen)"
      @keydown="onKeydown($event, column)"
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
</template>

<style scoped lang="scss" src="./TimeColumns.scss"></style>
