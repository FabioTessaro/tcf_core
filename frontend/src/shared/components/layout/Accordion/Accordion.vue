<script setup lang="ts">
// Accordion (06.01): stacked headers that show or hide their content, for
// long pages of related sections where people need one or two at a time.
// Several open by default: opening one never closes another (single-open
// only for short sets). Boxed (1 px border, rules between) or subtle (rules
// only). The indicator is one kind per area. Headers are buttons with
// aria-expanded inside a heading; content is a region labelled by its
// header. Enter / Space toggle; ↑ ↓ Home End move between headers. On
// submit, items with errors open and show a count; openErrors() opens them
// and focuses the first invalid field. One level: no accordion inside an
// accordion.
//
// Radio accordion (06.01.2): exactly one item chosen and open; the headers
// are radios in a radiogroup (↑ ↓ move and choose) and switching keeps what
// was typed in the others.
import { computed, nextTick, onMounted, provide, ref, watch } from "vue";

import { accordionKey, type AccordionProps, type AccordionValue } from "./Accordion.types";

const props = withDefaults(defineProps<AccordionProps>(), {
  modelValue: undefined,
  multiple: true,
  variant: "boxed",
  indicator: "chevron",
  radio: false,
  label: undefined,
  headingLevel: 3,
});

const emit = defineEmits<{
  "update:modelValue": [value: AccordionValue | AccordionValue[] | null];
}>();

defineSlots<{ default?: () => unknown }>();

const root = ref<HTMLElement>();
const radio = computed(() => props.radio);

// Uncontrolled when no v-model is given.
const local = ref<AccordionValue[]>([]);
watch(
  () => props.modelValue,
  (value) => {
    if (value === undefined) return;
    local.value =
      value === null ? [] : Array.isArray(value) ? [...value] : [value as AccordionValue];
  },
  { immediate: true },
);

function commit(next: AccordionValue[]): void {
  local.value = next;
  if (props.radio || !props.multiple) emit("update:modelValue", next[0] ?? null);
  else emit("update:modelValue", next);
}

const isOpen = (value: AccordionValue) => local.value.includes(value);

function open(value: AccordionValue): void {
  if (isOpen(value)) return;
  commit(props.multiple && !props.radio ? [...local.value, value] : [value]);
}

function toggle(value: AccordionValue): void {
  if (props.radio) {
    open(value);
    return;
  }
  if (isOpen(value)) commit(local.value.filter((item) => item !== value));
  else open(value);
}

function headers(): HTMLElement[] {
  return [...(root.value?.querySelectorAll<HTMLElement>("[data-accordion-header]") ?? [])].filter(
    (header) => !header.hasAttribute("disabled") && header.closest(".accordion") === root.value,
  );
}

function onHeaderKeydown(event: KeyboardEvent): void {
  const all = headers();
  const from = all.indexOf(event.currentTarget as HTMLElement);
  if (from < 0) return;
  let to: number;
  if (event.key === "ArrowDown") to = (from + 1) % all.length;
  else if (event.key === "ArrowUp") to = (from - 1 + all.length) % all.length;
  else if (event.key === "Home") to = 0;
  else if (event.key === "End") to = all.length - 1;
  else return;
  event.preventDefault();
  const target = all.at(to);
  target?.focus();
  // Radio: moving chooses.
  if (props.radio && target) target.click();
}

// Radio: one tab stop, the chosen header (or the first).
function syncRadioTabs(): void {
  if (!props.radio) return;
  const all = headers().filter((header) => header.getAttribute("aria-disabled") !== "true");
  const chosen = all.find((header) => header.getAttribute("aria-checked") === "true") ?? all[0];
  for (const header of all) header.tabIndex = header === chosen ? 0 : -1;
}
onMounted(syncRadioTabs);
watch(local, () => void nextTick(syncRadioTabs), { deep: true });

/** Open every item with errors and focus the first invalid field. */
async function openErrors(): Promise<void> {
  const items = [...(root.value?.querySelectorAll<HTMLElement>("[data-accordion-errors]") ?? [])];
  for (const item of items) {
    const value = item.dataset.accordionValue;
    const match = value === undefined ? undefined : itemValues.get(value);
    if (match !== undefined) open(match);
  }
  await new Promise((resolve) => requestAnimationFrame(resolve));
  root.value?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
}

// Item values by their string form (data attributes are strings).
const itemValues = new Map<string, AccordionValue>();

provide(accordionKey, {
  isOpen,
  toggle,
  open,
  props,
  radio,
  onHeaderKeydown,
  register: (value: AccordionValue) => void itemValues.set(String(value), value),
});

defineExpose({ openErrors, open, toggle });
</script>

<template>
  <div
    ref="root"
    class="accordion"
    :data-variant="props.variant"
    :data-radio="props.radio || undefined"
    :role="props.radio ? 'radiogroup' : undefined"
    :aria-label="props.radio ? props.label : undefined"
  >
    <slot />
  </div>
</template>

<style scoped lang="scss" src="./Accordion.scss"></style>
