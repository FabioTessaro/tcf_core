<script setup lang="ts">
// The calendar of the date picker (05.23): a month as a grid (APG date
// picker dialog). Arrows move by a day or a week, Home and End to the week's
// ends, Page Up / Down by a month (with Shift a year), Enter or Space
// choose; disabled days are greyed and skipped. Each day is named in full
// ("Friday 28 November 2026"); today is outlined in accent, the chosen day
// solid accent; a range's ends are cut at 10° where they join its
// accent-subtle middle. The header's month opens a month and year chooser.
// A month change slides the days 16 px in the direction of travel (200).
import { computed, nextTick, ref, watch } from "vue";

import {
  addDays,
  addMonths,
  addYears,
  dateParts,
  daysInMonth,
  formatLongDate,
  formatMonthYear,
  makeDate,
  monthGrid,
  monthNames,
  weekday,
  weekdayNames,
  weekStart,
  type IsoDate,
} from "@shared/utils";

import { Icon } from "../../primitives/Icon";

import { useTexts } from "@shared/composables";

const props = withDefaults(
  defineProps<{
    /** The chosen day, or a range's start. */
    start?: IsoDate | null;
    /** A range's end. */
    end?: IsoDate | null;
    range?: boolean;
    today: IsoDate;
    min?: IsoDate;
    max?: IsoDate;
    isDisabled?: (date: IsoDate) => boolean;
    /** Names the grid ("Delivery date"). */
    label: string;
  }>(),
  { start: null, end: null, range: false, min: undefined, max: undefined, isDisabled: undefined },
);

const emit = defineEmits<{ pick: [date: IsoDate] }>();

const { t, locale } = useTexts();

const focusDate = ref<IsoDate>(props.start ?? props.today);
const view = ref<"days" | "months">("days");
const direction = ref<"next" | "previous">("next");
const hovered = ref<IsoDate>();
const grid = ref<HTMLElement>();

const shown = computed(() => dateParts(focusDate.value));
const weeks = computed(() => monthGrid(shown.value.year, shown.value.month, locale.value));
const weekdays = computed(() => ({
  short: weekdayNames(locale.value, "short"),
  long: weekdayNames(locale.value, "long"),
}));
const title = computed(() => formatMonthYear(shown.value.year, shown.value.month, locale.value));
const months = computed(() => monthNames(locale.value, "short"));

watch(
  () => props.start,
  (start) => {
    if (start) focusDate.value = start;
  },
);

function disabled(date: IsoDate): boolean {
  if (props.min && date < props.min) return true;
  if (props.max && date > props.max) return true;
  return Boolean(props.isDisabled?.(date));
}

const inMonth = (date: IsoDate) => dateParts(date).month === shown.value.month;

/** The range drawn: the chosen one, or the start and the hovered day. */
const span = computed<[IsoDate, IsoDate] | undefined>(() => {
  if (!props.range || !props.start) return undefined;
  const other = props.end ?? hovered.value;
  if (!other) return undefined;
  return other < props.start ? [other, props.start] : [props.start, other];
});

function cellState(date: IsoDate): Record<string, true | undefined> {
  const [from, to] = span.value ?? [];
  const selected = date === props.start || date === props.end;
  return {
    "data-today": date === props.today || undefined,
    "data-selected": selected || undefined,
    "data-outside": !inMonth(date) || undefined,
    "data-range-start": (from && date === from && from !== to) || undefined,
    "data-range-end": (to && date === to && from !== to) || undefined,
    "data-range-middle": (from && to && date > from && date < to) || undefined,
  };
}

// --- Moving ---------------------------------------------------------------------------

function changeMonth(months: number): void {
  direction.value = months > 0 ? "next" : "previous";
  focusDate.value = addMonths(focusDate.value, months);
}

/** Move by DAYS, skipping disabled days (not past the bounds). */
function moveBy(days: number): void {
  let next = addDays(focusDate.value, days);
  for (let guard = 0; guard < 366 && disabled(next); guard += 1) {
    if ((props.min && next < props.min) || (props.max && next > props.max)) return;
    next = addDays(next, days > 0 ? 1 : -1);
  }
  if (disabled(next)) return;
  direction.value = next > focusDate.value ? "next" : "previous";
  focusDate.value = next;
}

function focusActive(): void {
  void nextTick(() => grid.value?.querySelector<HTMLElement>('[tabindex="0"]')?.focus());
}

function onKeydown(event: KeyboardEvent): void {
  const first = weekStart(locale.value);
  const offset = (weekday(focusDate.value) - first + 7) % 7;
  const keys = new Map<string, () => void>([
    ["ArrowRight", () => moveBy(1)],
    ["ArrowLeft", () => moveBy(-1)],
    ["ArrowDown", () => moveBy(7)],
    ["ArrowUp", () => moveBy(-7)],
    ["Home", () => moveBy(-offset)],
    ["End", () => moveBy(6 - offset)],
    ["PageUp", () => (event.shiftKey ? jumpYears(-1) : changeMonth(-1))],
    ["PageDown", () => (event.shiftKey ? jumpYears(1) : changeMonth(1))],
    ["Enter", () => choose(focusDate.value)],
    [" ", () => choose(focusDate.value)],
  ]);
  const action = keys.get(event.key);
  if (!action) return;
  event.preventDefault();
  action();
  focusActive();
}

function jumpYears(years: number): void {
  direction.value = years > 0 ? "next" : "previous";
  focusDate.value = addYears(focusDate.value, years);
}

function choose(date: IsoDate): void {
  if (disabled(date)) return;
  focusDate.value = date;
  emit("pick", date);
}

// --- Months and years --------------------------------------------------------------

function openMonths(): void {
  view.value = "months";
  void nextTick(() =>
    grid.value?.querySelector<HTMLElement>('.date-calendar-month[tabindex="0"]')?.focus(),
  );
}

function chooseMonth(month: number): void {
  const { year, day } = shown.value;
  focusDate.value = makeDate(year, month, Math.min(day, daysInMonth(year, month)));
  view.value = "days";
  focusActive();
}

function onMonthKeydown(event: KeyboardEvent, month: number): void {
  const steps = new Map([
    ["ArrowRight", 1],
    ["ArrowLeft", -1],
    ["ArrowDown", 3],
    ["ArrowUp", -3],
  ]);
  const step = steps.get(event.key);
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    view.value = "days";
    focusActive();
    return;
  }
  if (event.key === "PageUp" || event.key === "PageDown") {
    event.preventDefault();
    jumpYears(event.key === "PageUp" ? -1 : 1);
    return;
  }
  if (step === undefined) return;
  event.preventDefault();
  const next = Math.min(12, Math.max(1, month + step));
  const { year, day } = shown.value;
  focusDate.value = makeDate(year, next, Math.min(day, 28));
  void nextTick(() =>
    grid.value?.querySelector<HTMLElement>('.date-calendar-month[tabindex="0"]')?.focus(),
  );
}

defineExpose({ focus: focusActive });
</script>

<template>
  <div ref="grid" class="date-calendar">
    <div class="date-calendar-head">
      <button
        type="button"
        class="date-calendar-nav"
        :aria-label="
          view === 'days' ? t('common.form.date.previousMonth') : t('common.form.date.previousYear')
        "
        @click="view === 'days' ? changeMonth(-1) : jumpYears(-1)"
      >
        <Icon name="chevron_left" size="l" />
      </button>
      <button
        type="button"
        class="date-calendar-title"
        :aria-label="`${view === 'days' ? title : shown.year}, ${t('common.form.date.chooseMonth')}`"
        :aria-expanded="view === 'months'"
        aria-live="polite"
        @click="view === 'days' ? openMonths() : ((view = 'days'), focusActive())"
      >
        {{ view === "days" ? title : shown.year }}
        <Icon name="expand_more" size="m" />
      </button>
      <button
        type="button"
        class="date-calendar-nav"
        :aria-label="
          view === 'days' ? t('common.form.date.nextMonth') : t('common.form.date.nextYear')
        "
        @click="view === 'days' ? changeMonth(1) : jumpYears(1)"
      >
        <Icon name="chevron_right" size="l" />
      </button>
    </div>
    <div
      v-if="view === 'months'"
      class="date-calendar-months"
      role="group"
      :aria-label="String(shown.year)"
    >
      <button
        v-for="(name, index) in months"
        :key="name"
        type="button"
        class="date-calendar-month"
        :tabindex="index + 1 === shown.month ? 0 : -1"
        :aria-pressed="index + 1 === shown.month"
        :aria-current="
          shown.year === dateParts(today).year && index + 1 === dateParts(today).month
            ? 'date'
            : undefined
        "
        @click="chooseMonth(index + 1)"
        @keydown="onMonthKeydown($event, index + 1)"
      >
        {{ name }}
      </button>
    </div>
    <Transition v-else :name="`date-calendar-${direction}`" mode="out-in">
      <table
        :key="`${shown.year}-${shown.month}`"
        class="date-calendar-grid"
        role="grid"
        :aria-label="`${props.label}, ${title}`"
        @keydown="onKeydown"
        @pointerleave="hovered = undefined"
      >
        <thead>
          <tr>
            <th
              v-for="(name, index) in weekdays.short"
              :key="name"
              scope="col"
              :abbr="weekdays.long[index]"
            >
              {{ name }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="week in weeks" :key="week[0]">
            <td
              v-for="date in week"
              :key="date"
              class="date-calendar-cell"
              :aria-selected="date === props.start || date === props.end"
              v-bind="cellState(date)"
            >
              <button
                type="button"
                class="date-calendar-day"
                :tabindex="date === focusDate ? 0 : -1"
                :aria-label="formatLongDate(date, locale)"
                :aria-current="date === props.today ? 'date' : undefined"
                :aria-disabled="disabled(date) || undefined"
                @click="choose(date)"
                @pointerenter="hovered = date"
                @focus="focusDate = date"
              >
                {{ dateParts(date).day }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </Transition>
  </div>
</template>

<style scoped lang="scss" src="./DateCalendar.scss"></style>
