<script setup lang="ts">
// Cascade select (05.20): a value from a hierarchy (division, system,
// sub-system, part), one level at a time; only leaves can be chosen. On
// desktop the levels open as columns to the right (140–200 each, 3 at most,
// then they glide left; in 280 with a 16 px slide); a click or → opens a
// level (extend: also resting the pointer 200 on a row, unless the columns
// would move), ← goes back, Enter chooses a leaf. On phones a drill-down sheet
// with a back arrow and the current path; choosing a leaf closes it. The
// field shows the full path with slanted separators; a long one keeps the
// last levels that fit and folds the rest into "…" (never the leaf), the
// whole path in the tooltip and the accessible name. A combobox over a tree
// (treeitems with aria-level).
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type ComponentPublicInstance,
} from "vue";

import { useFieldControl, usePhone, useTexts } from "@shared/composables";
import { vTooltip } from "@shared/directives";
import { tokenMs, tokenPx } from "@shared/utils";

import { Icon } from "../../primitives/Icon";
import { FieldBox } from "../FieldBox";
import { FieldPanel } from "../FieldPanel";
import type { OptionValue } from "../OptionList";

import type { CascadeOption, CascadeSelectProps } from "./CascadeSelect.types";

const props = withDefaults(defineProps<CascadeSelectProps>(), {
  modelValue: null,
  placeholder: undefined,
  overflow: "slide",
  clearable: false,
  icon: undefined,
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

const emit = defineEmits<{
  "update:modelValue": [value: OptionValue | null];
  change: [value: OptionValue | null];
}>();

const { t } = useTexts(() => props.texts);
const control = useFieldControl(props, "cascade");
const phone = usePhone();

const box = ref<ComponentPublicInstance>();
const trigger = ref<HTMLElement>();
const pathBox = ref<HTMLElement>();
const anchor = computed(() => (box.value?.$el as HTMLElement | undefined) ?? null);
const treeId = computed(() => `${control.id.value}-tree`);

const open = ref(false);
/** The opened parent at each level (indices into that level's list). */
const opened = ref<number[]>([]);
/** The keyboard's row: level and index. */
const active = ref({ level: 0, index: -1 });

// --- The hierarchy -----------------------------------------------------------------------

/** The chain of options from the root to the leaf VALUE, or [] when missing. */
function pathTo(
  value: OptionValue | null,
  level: readonly CascadeOption[] = props.options,
): CascadeOption[] {
  if (value === null) return [];
  for (const option of level) {
    if (option.value === value && !option.children?.length) return [option];
    if (option.children?.length) {
      const below = pathTo(value, option.children);
      if (below.length) return [option, ...below];
    }
  }
  return [];
}

function indicesTo(value: OptionValue | null): number[] {
  const chain = pathTo(value);
  const indices: number[] = [];
  let level: readonly CascadeOption[] = props.options;
  for (const option of chain) {
    const index = level.indexOf(option);
    indices.push(index);
    level = option.children ?? [];
  }
  return indices;
}

const chosenPath = computed(() => pathTo(props.modelValue));
const fullPath = computed(() =>
  chosenPath.value.map((option) => option.label).join(` ${t("common.form.cascade.separator")} `),
);

/** The lists shown: the root, then the children of each opened parent. */
const columns = computed(() => {
  const lists: (readonly CascadeOption[])[] = [props.options];
  for (const index of opened.value) {
    const children = lists.at(-1)?.at(index)?.children;
    if (!children?.length) break;
    lists.push(children);
  }
  return lists;
});
// How many columns fit on the screen (the panel shifts to stay in view).
const screenWidth = ref(typeof window === "undefined" ? 0 : window.innerWidth);
const onResize = () => (screenWidth.value = window.innerWidth);
onMounted(() => window.addEventListener("resize", onResize, { passive: true }));
onBeforeUnmount(() => window.removeEventListener("resize", onResize));
const fitting = computed(() => {
  const room = screenWidth.value - 2 * tokenPx("--space-4", 16);
  return Math.max(1, Math.floor(room / tokenPx("--width-cascade-column-max", 200)));
});
/** Desktop: slide keeps 3 levels, extend as many as fit; phones: the current one. */
const firstShown = computed(() => {
  if (phone.value) return columns.value.length - 1;
  const shown = props.overflow === "extend" ? fitting.value : Math.min(3, fitting.value);
  return Math.max(0, columns.value.length - shown);
});
/** Desktop: the level before the first column shown, named on the back column. */
const hiddenParent = computed(() =>
  firstShown.value > 0
    ? columns.value.at(firstShown.value - 1)?.at(opened.value.at(firstShown.value - 1) ?? -1)
    : undefined,
);

const isParent = (option: CascadeOption | undefined) => Boolean(option?.children?.length);
const rowId = (level: number, index: number) => `${treeId.value}-${level}-${index}`;

// --- Opening and moving ------------------------------------------------------------------

// Hover intent state (see onHover).
let hoverTimer: ReturnType<typeof setTimeout> | undefined;
let lastPointer = "";
let hovered = "";

function setOpen(next: boolean): void {
  if (next === open.value || control.disabled.value || control.readonly.value) return;
  open.value = next;
  clearTimeout(hoverTimer);
  hovered = "";
  if (next) {
    const indices = indicesTo(props.modelValue);
    opened.value = indices.slice(0, -1);
    const last = indices.at(-1);
    active.value = { level: opened.value.length, index: last ?? firstEnabled(0) };
  }
}

function firstEnabled(level: number): number {
  return columns.value.at(level)?.findIndex((option) => !option.disabled) ?? -1;
}

function openLevel(level: number, index: number): void {
  const option = columns.value.at(level)?.at(index);
  if (!isParent(option) || option?.disabled) return;
  opened.value = [...opened.value.slice(0, level), index];
}

function goIn(): void {
  const { level, index } = active.value;
  const option = columns.value.at(level)?.at(index);
  if (!isParent(option) || option?.disabled) return;
  openLevel(level, index);
  void nextTick(() => (active.value = { level: level + 1, index: firstEnabled(level + 1) }));
}

function goBack(): void {
  const level = active.value.level;
  if (level === 0) return;
  const parent = opened.value.at(level - 1) ?? 0;
  opened.value = opened.value.slice(0, level - 1);
  active.value = { level: level - 1, index: parent };
}

/** Phones: the back arrow of the drill-down. */
function back(): void {
  active.value = { level: columns.value.length - 1, index: 0 };
  goBack();
}

function move(step: number): void {
  const list = columns.value.at(active.value.level) ?? [];
  let index = active.value.index;
  for (let count = 0; count < list.length; count += 1) {
    index = Math.min(list.length - 1, Math.max(0, index + step));
    if (!list.at(index)?.disabled) break;
  }
  active.value = { level: active.value.level, index };
  // Desktop: moving onto a parent shows its children.
  if (!phone.value) {
    opened.value = opened.value.slice(0, active.value.level);
    if (isParent(list.at(index))) openLevel(active.value.level, index);
  }
}

function pick(level: number, index: number): void {
  const option = columns.value.at(level)?.at(index);
  if (!option || option.disabled) return;
  if (isParent(option)) {
    active.value = { level, index };
    goIn();
    return;
  }
  emit("update:modelValue", option.value);
  emit("change", option.value);
  setOpen(false);
  trigger.value?.focus();
}

// Hover (desktop): the row under the pointer is marked at once. Levels open
// on hover only in extend, and only when the columns stay put: a slide moves
// another row under a pointer still on its way and would open it too. Slide
// menus (and extend ones out of room) open levels on a click or →. Hover
// intent: levels change only after --delay-menu-open (200) of the pointer
// resting there, so a pass across rows, or the diagonal towards an open
// level, does not open or close levels on the way. Only a real pointer move
// counts: when the columns move under a still pointer, nothing opens.

/** Whether hovering the row at LEVEL / INDEX may open and close levels. */
function hoverOpens(level: number, index: number): boolean {
  if (props.overflow !== "extend") return false;
  const length = level + 1 + (isParent(columns.value.at(level)?.at(index)) ? 1 : 0);
  return Math.max(0, length - fitting.value) === firstShown.value;
}

function onHover(event: PointerEvent, level: number, index: number): void {
  if (phone.value || event.pointerType !== "mouse") return;
  const at = `${event.clientX},${event.clientY}`;
  if (at === lastPointer) return;
  lastPointer = at;
  if (hovered === `${level}-${index}`) return;
  hovered = `${level}-${index}`;
  active.value = { level, index };
  clearTimeout(hoverTimer);
  if (!hoverOpens(level, index)) return;
  hoverTimer = setTimeout(
    () => {
      if (active.value.level !== level || active.value.index !== index) return;
      opened.value = opened.value.slice(0, level);
      openLevel(level, index);
    },
    tokenMs("--delay-menu-open", 200),
  );
}

onBeforeUnmount(() => clearTimeout(hoverTimer));

function clear(): void {
  emit("update:modelValue", null);
  emit("change", null);
}

function onKeydown(event: KeyboardEvent): void {
  if (control.disabled.value || control.readonly.value) return;
  if (!open.value) {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      setOpen(true);
    }
    return;
  }
  const keys = new Map<string, () => void>([
    ["ArrowDown", () => move(1)],
    ["ArrowUp", () => move(-1)],
    ["ArrowRight", goIn],
    ["ArrowLeft", goBack],
    ["Home", () => move(-Infinity)],
    ["End", () => move(Infinity)],
    ["Enter", () => pick(active.value.level, active.value.index)],
    [" ", () => pick(active.value.level, active.value.index)],
  ]);
  const action = keys.get(event.key);
  if (action) {
    event.preventDefault();
    action();
    return;
  }
  if (event.key === "Tab") setOpen(false);
}

function onDismiss(reason: "escape" | "outside"): void {
  setOpen(false);
  if (reason === "escape") trigger.value?.focus();
}

// --- The path in the field: the last levels that fit ------------------------------------

const folded = ref(0);
let observer: ResizeObserver | undefined;

async function fit(): Promise<void> {
  folded.value = 0;
  await nextTick();
  const element = pathBox.value;
  if (!element) return;
  while (element.scrollWidth > element.clientWidth && folded.value < chosenPath.value.length - 1) {
    folded.value += 1;
    await nextTick();
  }
}

onMounted(() => {
  void fit();
  if (typeof ResizeObserver !== "undefined" && anchor.value) {
    observer = new ResizeObserver(() => void fit());
    observer.observe(anchor.value);
  }
});
onBeforeUnmount(() => observer?.disconnect());
watch(chosenPath, () => void fit());

const shownPath = computed(() => chosenPath.value.slice(folded.value));
const activeId = computed(() =>
  open.value && active.value.index >= 0 ? rowId(active.value.level, active.value.index) : undefined,
);
const currentTitle = computed(() => {
  const level = columns.value.length - 1;
  if (level === 0) return control.label.value;
  return columns.value.at(level - 1)?.at(opened.value.at(level - 1) ?? 0)?.label ?? "";
});
</script>

<template>
  <div class="cascade-select" :data-fluid="control.fluid.value || undefined">
    <FieldBox
      :id="control.id.value"
      ref="box"
      class="cascade-select-box"
      :size="control.size.value"
      :variant="control.variant.value"
      :invalid="control.invalid.value"
      :disabled="control.disabled.value"
      :readonly="control.readonly.value"
      :filled="chosenPath.length > 0"
      :label="control.label.value"
      :label-id="control.field?.labelId"
      :label-position="control.labelPosition.value"
      :float-placement="control.floatPlacement.value"
      :required="control.required.value"
      :icon="props.icon"
      :clearable="props.clearable && !control.required.value"
      :clear-label="t('common.form.clear', { label: control.label.value })"
      :fluid="control.fluid.value"
      :data-open="open || undefined"
      @clear="clear"
      @click="setOpen(!open)"
    >
      <div
        :id="control.id.value"
        ref="trigger"
        v-tooltip="folded ? fullPath : undefined"
        class="field-box-input cascade-select-value"
        role="combobox"
        aria-haspopup="tree"
        :tabindex="control.disabled.value ? -1 : 0"
        :aria-expanded="open"
        :aria-controls="open ? treeId : undefined"
        :aria-activedescendant="phone ? undefined : activeId"
        :aria-labelledby="control.ariaLabel.value ? undefined : control.labelledBy.value"
        :aria-label="control.ariaLabel.value"
        :aria-describedby="control.describedBy.value"
        :aria-required="control.required.value || undefined"
        :aria-invalid="control.invalid.value || undefined"
        :aria-disabled="control.disabled.value || undefined"
        :aria-readonly="control.readonly.value || undefined"
        :data-placeholder="!chosenPath.length || undefined"
        @keydown="onKeydown"
      >
        <span ref="pathBox" class="cascade-select-path" aria-hidden="true">
          <template v-if="shownPath.length">
            <template v-if="folded">
              <span class="cascade-select-fold">…</span>
              <span class="cascade-select-separator" />
            </template>
            <template v-for="(option, index) in shownPath" :key="String(option.value)">
              <span
                class="cascade-select-level"
                :data-leaf="index === shownPath.length - 1 || undefined"
                >{{ option.label }}</span
              >
              <span v-if="index < shownPath.length - 1" class="cascade-select-separator" />
            </template>
          </template>
          <template v-else-if="control.labelPosition.value !== 'float'">{{
            props.placeholder
          }}</template>
        </span>
        <span class="cascade-select-name">{{ fullPath || props.placeholder }}</span>
      </div>
      <template #trailing>
        <Icon
          v-if="!control.readonly.value"
          class="cascade-select-chevron"
          name="expand_more"
          size="l"
        />
      </template>
    </FieldBox>
    <input v-if="props.name" type="hidden" :name="props.name" :value="props.modelValue ?? ''" />
    <FieldPanel
      :id="`${treeId}-panel`"
      :open="open"
      :anchor="anchor"
      :title="phone ? currentTitle : control.label.value"
      :match-width="false"
      wide
      :step="columns.length"
      @update:open="(next: boolean) => setOpen(next)"
      @dismiss="onDismiss"
    >
      <div
        :id="treeId"
        class="cascade-select-columns"
        role="tree"
        :aria-label="control.label.value || control.ariaLabel.value"
        :data-phone="phone || undefined"
      >
        <button
          v-if="phone && columns.length > 1"
          type="button"
          class="cascade-select-back"
          @click="back"
        >
          <Icon name="arrow_back" size="l" />{{ t("common.form.cascade.back") }}
        </button>
        <button
          v-if="!phone && hiddenParent"
          v-tooltip="hiddenParent.label"
          type="button"
          class="cascade-select-earlier"
          tabindex="-1"
          :aria-label="t('common.form.cascade.back')"
          @mousedown.prevent
          @click="back"
        >
          <Icon name="chevron_left" size="l" />
        </button>
        <TransitionGroup name="cascade-column">
          <ul
            v-for="level in columns.length - firstShown"
            :key="firstShown + level - 1"
            class="cascade-select-column"
            role="presentation"
          >
            <li
              v-for="(option, index) in columns[firstShown + level - 1]"
              :id="rowId(firstShown + level - 1, index)"
              :key="String(option.value)"
              class="cascade-select-row"
              role="treeitem"
              :aria-level="firstShown + level"
              :aria-setsize="columns[firstShown + level - 1]?.length"
              :aria-posinset="index + 1"
              :aria-expanded="
                isParent(option) ? opened[firstShown + level - 1] === index : undefined
              "
              :aria-selected="isParent(option) ? undefined : option.value === props.modelValue"
              :aria-disabled="option.disabled || undefined"
              :data-active="
                (active.level === firstShown + level - 1 && active.index === index) || undefined
              "
              :data-open="opened[firstShown + level - 1] === index || undefined"
              @mousedown.prevent
              @click="pick(firstShown + level - 1, index)"
              @pointermove="onHover($event, firstShown + level - 1, index)"
            >
              <Icon v-if="option.icon" :name="option.icon" size="l" />
              <span class="cascade-select-label">{{ option.label }}</span>
              <Icon
                v-if="isParent(option)"
                class="cascade-select-more"
                name="chevron_right"
                size="l"
              />
              <Icon
                v-else-if="option.value === props.modelValue"
                class="cascade-select-check"
                name="check"
                size="l"
              />
            </li>
          </ul>
        </TransitionGroup>
      </div>
    </FieldPanel>
  </div>
</template>

<style scoped lang="scss" src="./CascadeSelect.scss"></style>
