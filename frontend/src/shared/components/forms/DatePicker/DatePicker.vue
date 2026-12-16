<script setup lang="ts">
// Date & time picker (05.23): type a date, or pick it from a calendar; the
// field always accepts typing in the locale's format (dd/mm/yyyy in
// Italian), stored as ISO 8601. Variants: one date, a range, a time (15 min
// steps) and a date with a time, read and typed on the clocks of a zone
// (Luxon: no lost hours across clock changes) and stored as a UTC instant.
// The button opens a popover on desktop (160 in, 120 out): a grid where
// arrows move days and Page Up / Down months; picking a date closes it. On
// phones a full-screen picker with large cells and Done in the header.
// Typed mistakes say what is wrong ("November has 30 days.").
import { computed, nextTick, ref, watch, type ComponentPublicInstance } from "vue";

import { useFieldControl, usePhone, useTexts } from "@shared/composables";
import {
  dateHint,
  datePattern,
  formatDate,
  formatTime,
  instantToLocal,
  isIsoDate,
  isIsoTime,
  localToInstant,
  localZone,
  meridiems,
  monthNames,
  nowTime,
  parseDate,
  parseTime,
  today,
  uses12Hours,
  zoneOffsetName,
  type IsoDate,
  type IsoTime,
} from "@shared/utils";

import { Dialog } from "../../overlays/Dialog";
import { Icon } from "../../primitives/Icon";
import { FieldBox } from "../FieldBox";
import { FieldPanel } from "../FieldPanel";

import DateCalendar from "./DateCalendar.vue";
import type { DatePickerProps, DateRange } from "./DatePicker.types";
import TimeColumns from "./TimeColumns.vue";

const props = withDefaults(defineProps<DatePickerProps>(), {
  modelValue: null,
  mode: "date",
  zone: undefined,
  showZone: undefined,
  min: undefined,
  max: undefined,
  isDisabled: undefined,
  minuteStep: 1,
  showToday: true,
  name: undefined,
  id: undefined,
  ariaLabel: undefined,
  invalid: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  size: undefined,
  variant: undefined,
  fluid: undefined,
});

type Value = string | DateRange | null;

const emit = defineEmits<{
  "update:modelValue": [value: Value];
  change: [value: Value];
}>();

const { t, locale } = useTexts(() => props.texts);
const control = useFieldControl(props, "date");
const phone = usePhone();

const box = ref<ComponentPublicInstance>();
const button = ref<HTMLButtonElement>();
const firstInput = ref<HTMLInputElement>();
const calendar = ref<InstanceType<typeof DateCalendar>>();
const times = ref<InstanceType<typeof TimeColumns>>();
const anchor = computed(() => (box.value?.$el as HTMLElement | undefined) ?? null);
const panelId = computed(() => `${control.id.value}-picker`);

const zone = computed(() => props.zone ?? localZone());
const hasDate = computed(() => props.mode !== "time");
const hasTime = computed(() => props.mode === "time" || props.mode === "datetime");
const pattern = computed(() => datePattern(locale.value));
// The format hint in the language's letters ("gg/mm/aaaa").
const hint = computed(() =>
  dateHint(pattern.value, {
    day: t("common.form.date.letters.day"),
    month: t("common.form.date.letters.month"),
    year: t("common.form.date.letters.year"),
  }),
);
const timeHint = computed(() =>
  uses12Hours(locale.value) ? `h:mm ${meridiems(locale.value)[0]}` : "hh:mm",
);
const todayDate = computed(() => today(props.mode === "datetime" ? zone.value : localZone()));

// --- The value as local parts ---------------------------------------------------------

interface Parts {
  start: IsoDate | null;
  end: IsoDate | null;
  time: IsoTime | null;
}

const local = computed<Parts>(() => {
  const value = props.modelValue;
  const empty: Parts = { start: null, end: null, time: null };
  if (value === null || value === undefined) return empty;
  if (props.mode === "range" && typeof value === "object") {
    return { start: value.start, end: value.end, time: null };
  }
  if (typeof value !== "string") return empty;
  if (props.mode === "time") return { ...empty, time: isIsoTime(value) ? value : null };
  if (props.mode === "datetime") {
    const moment = instantToLocal(value, zone.value);
    return moment ? { start: moment.date, end: null, time: moment.time } : empty;
  }
  return { ...empty, start: isIsoDate(value) ? value : null };
});

function toValue(parts: Parts): Value {
  if (props.mode === "range") {
    return parts.start || parts.end ? { start: parts.start, end: parts.end } : null;
  }
  if (props.mode === "time") return parts.time;
  if (props.mode === "datetime") {
    if (!parts.start) return null;
    return localToInstant(parts.start, parts.time ?? "00:00", zone.value);
  }
  return parts.start;
}

function same(a: Value, b: Value): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function commit(parts: Parts): void {
  const value = toValue(parts);
  if (same(value, props.modelValue ?? null)) return;
  emit("update:modelValue", value);
  emit("change", value);
}

// --- Typing --------------------------------------------------------------------------

const texts = ref({ start: "", end: "", time: "" });
const editing = ref<keyof typeof texts.value>();
const errors = ref<Partial<Record<keyof Parts, string>>>({});

function showParts(parts: Parts): void {
  const next = {
    start: parts.start ? formatDate(parts.start, locale.value) : "",
    end: parts.end ? formatDate(parts.end, locale.value) : "",
    time: parts.time ? formatTime(parts.time, locale.value) : "",
  };
  if (editing.value !== "start") texts.value.start = next.start;
  if (editing.value !== "end") texts.value.end = next.end;
  if (editing.value !== "time") texts.value.time = next.time;
}

watch([local, locale], () => showParts(local.value), { immediate: true });

watch(errors, (map) => control.setError(map.start ?? map.end ?? map.time), { deep: true });

function readDate(text: string): { value: IsoDate | null } | { error: string } {
  const result = parseDate(text, locale.value);
  if (result === null) return { value: null };
  if ("error" in result) {
    if (result.error === "format")
      return { error: t("common.form.date.invalid", { pattern: hint.value }) };
    const month = monthNames(locale.value, "long").at(result.month - 1) ?? "";
    return { error: t("common.form.date.daysInMonth", { month, days: result.days }) };
  }
  const date = result.value;
  if (props.min && date < props.min) {
    return { error: t("common.form.date.before", { date: formatDate(props.min, locale.value) }) };
  }
  if (props.max && date > props.max) {
    return { error: t("common.form.date.after", { date: formatDate(props.max, locale.value) }) };
  }
  if (props.isDisabled?.(date)) {
    return { error: t("common.form.date.unavailable", { date: formatDate(date, locale.value) }) };
  }
  return { value: date };
}

function readTime(text: string): { value: IsoTime | null } | { error: string } {
  const result = parseTime(text, locale.value);
  if (result === undefined) {
    return {
      error: t("common.form.date.timeInvalid", { example: formatTime("14:30", locale.value) }),
    };
  }
  return { value: result };
}

/** Read every input; commit when all of them make sense. */
function commitTyped(): void {
  const parts: Parts = { ...local.value };
  const found: Partial<Record<keyof Parts, string>> = {};
  if (hasDate.value) {
    const read = readDate(texts.value.start);
    if ("error" in read) found.start = read.error;
    else parts.start = read.value;
  }
  if (props.mode === "range") {
    const read = readDate(texts.value.end);
    if ("error" in read) found.end = read.error;
    else parts.end = read.value;
  }
  if (hasTime.value) {
    const read = readTime(texts.value.time);
    if ("error" in read) found.time = read.error;
    else parts.time = read.value;
  }
  if (!found.start && !found.end && parts.start && parts.end && parts.end < parts.start) {
    found.end = t("common.form.date.rangeOrder");
  }
  if (props.mode === "datetime" && !parts.start && parts.time && !found.start) {
    found.start = t("common.form.date.invalid", { pattern: hint.value });
  }
  errors.value = found;
  if (Object.keys(found).length) return;
  commit(parts);
  showParts(parts);
}

function onInput(key: "start" | "end" | "time", event: Event): void {
  editing.value = key;
  const text = (event.target as HTMLInputElement).value;
  if (key === "start") texts.value.start = text;
  else if (key === "end") texts.value.end = text;
  else texts.value.time = text;
}

function onBlur(): void {
  editing.value = undefined;
  commitTyped();
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === "Enter") {
    editing.value = undefined;
    commitTyped();
  } else if (event.key === "ArrowDown" && event.altKey) {
    event.preventDefault();
    setOpen(true);
  }
}

// --- The picker ------------------------------------------------------------------------

const open = ref(false);
const draft = ref<Parts>({ start: null, end: null, time: null });

function setOpen(next: boolean): void {
  if (next === open.value || control.disabled.value || control.readonly.value) return;
  if (next) {
    editing.value = undefined;
    commitTyped();
    draft.value = { ...local.value };
  }
  open.value = next;
  if (next && !phone.value) {
    void nextTick(() => {
      if (hasDate.value) calendar.value?.focus();
      else times.value?.$el.querySelector("[role='listbox']")?.focus();
    });
  }
}

function close(focus = true): void {
  setOpen(false);
  if (focus) void nextTick(() => (phone.value ? button.value : firstInput.value)?.focus());
}

/** Desktop applies each change at once; phones wait for Done. */
function stage(parts: Parts): void {
  draft.value = parts;
  if (!phone.value) commit(parts);
}

function onPickDate(date: IsoDate): void {
  const current = draft.value;
  if (props.mode === "range") {
    if (!current.start || current.end || date < current.start) {
      stage({ ...current, start: date, end: null });
      return;
    }
    stage({ ...current, end: date });
    if (!phone.value) close();
    return;
  }
  stage({ ...current, start: date });
  if (props.mode === "date" && !phone.value) close();
}

function onPickTime(time: IsoTime): void {
  stage({ ...draft.value, time });
}

// --- Today / Now ---------------------------------------------------------------------
// One action to the current day or moment: "Today" for date and range (as a
// click on today in the calendar), "Now" for time and date-time (today and
// the time now, in the picker's zone, rounded down to the minute step).
// Unavailable when today is outside min / max or is a disabled day.

const quickLabel = computed(() =>
  hasTime.value ? t("common.form.date.now") : t("common.form.date.today"),
);
const quickDisabled = computed(() => {
  if (!hasDate.value) return false;
  const date = todayDate.value;
  return (
    (!!props.min && date < props.min) ||
    (!!props.max && date > props.max) ||
    !!props.isDisabled?.(date)
  );
});

function pickNow(): void {
  if (quickDisabled.value) return;
  if (props.mode === "date" || props.mode === "range") {
    onPickDate(todayDate.value);
    return;
  }
  const time = nowTime(props.mode === "datetime" ? zone.value : localZone(), props.minuteStep);
  stage({ ...draft.value, start: props.mode === "datetime" ? todayDate.value : null, time });
}

function done(): void {
  commit(draft.value);
  errors.value = {};
  close();
}

function onDismiss(reason: "escape" | "outside"): void {
  setOpen(false);
  if (reason === "escape") button.value?.focus();
}

const zoneLabel = computed(() => {
  if (props.mode !== "datetime" || props.showZone === false) return undefined;
  if (props.showZone === undefined && !props.zone) return undefined;
  const instant = typeof props.modelValue === "string" ? props.modelValue : undefined;
  return zoneOffsetName(zone.value, locale.value, instant);
});
const filled = computed(() => Object.values(texts.value).some(Boolean));
const placeholderShown = computed(() => !control.labelPosition.value.startsWith("float"));
const openLabel = computed(() =>
  props.mode === "time" ? t("common.form.date.openTime") : t("common.form.date.open"),
);
const pickerTitle = computed(() => control.label.value || openLabel.value);
</script>

<template>
  <div class="date-picker" :data-fluid="control.fluid.value || undefined">
    <FieldBox
      :id="control.id.value"
      ref="box"
      :size="control.size.value"
      :variant="control.variant.value"
      :invalid="control.invalid.value"
      :disabled="control.disabled.value"
      :readonly="control.readonly.value"
      :filled="filled"
      :label="control.label.value"
      :label-id="control.field?.labelId"
      :label-position="control.labelPosition.value"
      :float-placement="control.floatPlacement.value"
      :required="control.required.value"
      :suffix="zoneLabel"
      :fluid="control.fluid.value"
      :data-mode="props.mode"
    >
      <span class="date-picker-inputs">
        <input
          v-if="hasDate"
          :id="control.id.value"
          ref="firstInput"
          class="field-box-input date-picker-input"
          data-part="date"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          :value="texts.start"
          :placeholder="placeholderShown ? hint : undefined"
          :disabled="control.disabled.value"
          :readonly="control.readonly.value"
          :required="control.required.value"
          :aria-label="
            props.mode === 'range'
              ? `${control.label.value} ${t('common.form.date.start')}`
              : control.ariaLabel.value
          "
          :aria-invalid="Boolean(errors.start) || control.invalid.value || undefined"
          :aria-describedby="control.describedBy.value"
          @input="onInput('start', $event)"
          @blur="onBlur"
          @keydown="onKeydown"
        />
        <template v-if="props.mode === 'range'">
          <span class="date-picker-dash" aria-hidden="true">–</span>
          <input
            :id="`${control.id.value}-end`"
            class="field-box-input date-picker-input"
            data-part="date"
            type="text"
            inputmode="numeric"
            autocomplete="off"
            :value="texts.end"
            :placeholder="placeholderShown ? hint : undefined"
            :disabled="control.disabled.value"
            :readonly="control.readonly.value"
            :aria-label="`${control.label.value} ${t('common.form.date.end')}`"
            :aria-invalid="Boolean(errors.end) || control.invalid.value || undefined"
            :aria-describedby="control.describedBy.value"
            @input="onInput('end', $event)"
            @blur="onBlur"
            @keydown="onKeydown"
          />
        </template>
        <input
          v-if="hasTime"
          :id="hasDate ? `${control.id.value}-time` : control.id.value"
          :ref="(element) => !hasDate && (firstInput = element as HTMLInputElement)"
          class="field-box-input date-picker-input"
          data-part="time"
          type="text"
          autocomplete="off"
          :value="texts.time"
          :placeholder="placeholderShown || hasDate ? timeHint : undefined"
          :disabled="control.disabled.value"
          :readonly="control.readonly.value"
          :required="!hasDate && control.required.value"
          :aria-label="
            hasDate
              ? `${control.label.value} ${t('common.form.date.time')}`
              : control.ariaLabel.value
          "
          :aria-invalid="Boolean(errors.time) || control.invalid.value || undefined"
          :aria-describedby="control.describedBy.value"
          @input="onInput('time', $event)"
          @blur="onBlur"
          @keydown="onKeydown"
        />
      </span>
      <template #trailing>
        <button
          v-if="!control.readonly.value"
          ref="button"
          type="button"
          class="date-picker-button"
          aria-haspopup="dialog"
          :aria-expanded="open"
          :aria-controls="open ? panelId : undefined"
          :aria-label="openLabel"
          :disabled="control.disabled.value"
          @click="setOpen(!open)"
        >
          <Icon :name="props.mode === 'time' ? 'schedule' : 'calendar_today'" size="l" />
        </button>
      </template>
    </FieldBox>
    <input
      v-if="props.name"
      type="hidden"
      :name="props.name"
      :value="
        typeof props.modelValue === 'string'
          ? props.modelValue
          : JSON.stringify(props.modelValue ?? '')
      "
    />
    <FieldPanel
      v-if="!phone"
      :id="panelId"
      :open="open"
      :anchor="anchor"
      :sheet="false"
      :match-width="false"
      wide
      role="dialog"
      :label="pickerTitle"
      @update:open="(next: boolean) => setOpen(next)"
      @dismiss="onDismiss"
    >
      <div class="date-picker-panel">
        <DateCalendar
          v-if="hasDate"
          ref="calendar"
          :start="draft.start"
          :end="draft.end"
          :range="props.mode === 'range'"
          :today="todayDate"
          :min="props.min"
          :max="props.max"
          :is-disabled="props.isDisabled"
          :label="pickerTitle"
          @pick="onPickDate"
        />
        <TimeColumns
          v-if="hasTime"
          ref="times"
          :model-value="draft.time"
          :step="props.minuteStep"
          @update:model-value="onPickTime"
        />
      </div>
      <div v-if="props.showToday || hasTime" class="date-picker-foot">
        <button
          v-if="props.showToday"
          type="button"
          class="date-picker-now"
          :disabled="quickDisabled"
          @click="pickNow"
        >
          {{ quickLabel }}
        </button>
        <button v-if="hasTime" type="button" class="date-picker-done" @click="close()">
          {{ t("common.form.date.done") }}
        </button>
      </div>
    </FieldPanel>
    <Dialog
      v-else
      :open="open"
      :title="pickerTitle"
      full-screen
      :primary-label="t('common.form.date.done')"
      @update:open="(next: boolean) => !next && close()"
      @primary="done"
    >
      <p v-if="props.mode === 'range'" class="date-picker-range" aria-live="polite">
        {{
          t("common.form.date.range", {
            start: draft.start ? formatDate(draft.start, locale) : "…",
            end: draft.end ? formatDate(draft.end, locale) : "…",
          })
        }}
      </p>
      <DateCalendar
        v-if="hasDate"
        :start="draft.start"
        :end="draft.end"
        :range="props.mode === 'range'"
        :today="todayDate"
        :min="props.min"
        :max="props.max"
        :is-disabled="props.isDisabled"
        :label="pickerTitle"
        @pick="onPickDate"
      />
      <TimeColumns
        v-if="hasTime"
        :model-value="draft.time"
        :step="props.minuteStep"
        @update:model-value="onPickTime"
      />
      <button
        v-if="props.showToday"
        type="button"
        class="date-picker-now"
        :disabled="quickDisabled"
        @click="pickNow"
      >
        {{ quickLabel }}
      </button>
    </Dialog>
  </div>
</template>

<style scoped lang="scss" src="./DatePicker.scss"></style>
