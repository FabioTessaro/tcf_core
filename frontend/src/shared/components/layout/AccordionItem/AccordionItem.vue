<script setup lang="ts">
// One item of an accordion (06.01): a header (44 high, 48 on phones; 14 /
// 500, 600 when open; an icon and a count optional; an error count when
// fields inside are invalid) and its content (0 · 14 · 14). Expands in 200
// (height), collapses in 160; the chevron turns 180° in 200. On phones the
// open header sticks under the app bar while its content scrolls.
// In a radio accordion the header is a radio (52 high, the content inset
// 42; chosen: a 1 + 3 accent edge).
import { computed, getCurrentInstance, inject, watch } from "vue";

import { Icon } from "../../primitives/Icon";
import { accordionKey } from "../Accordion/Accordion.types";

import { useTexts } from "@shared/composables";
import type { AccordionItemProps } from "./AccordionItem.types";

const props = withDefaults(defineProps<AccordionItemProps>(), {
  icon: undefined,
  meta: undefined,
  errors: 0,
  description: undefined,
  aside: undefined,
  disabled: false,
});

defineSlots<{
  default?: () => unknown;
  /** Radio: on the right of the header, instead of aside. */
  aside?: () => unknown;
}>();

const accordion = inject(accordionKey);
if (!accordion) throw new Error("AccordionItem must be inside an Accordion");

const { t } = useTexts(() => props.texts);
const uid = `accordion-${getCurrentInstance()?.uid ?? 0}`;
const open = computed(() => accordion.isOpen(props.value));
const radio = accordion.radio;
accordion.register(props.value);

const indicator = computed(() => accordion.props.indicator ?? "chevron");
const icons = computed(() => {
  const kind = indicator.value;
  if (typeof kind === "object") return { closed: kind.closed, open: kind.open, turn: false };
  if (kind === "plus") return { closed: "add" as const, open: "remove" as const, turn: false };
  if (kind === "leading")
    return { closed: "chevron_right" as const, open: "chevron_right" as const, turn: true };
  return { closed: "expand_more" as const, open: "expand_more" as const, turn: true };
});

// Errors open the way.
watch(
  () => props.errors,
  (count, before) => {
    if (count > (before ?? 0) && !radio.value) accordion.open(props.value);
  },
);

function onClick(): void {
  if (!props.disabled) accordion?.toggle(props.value);
}
</script>

<template>
  <div
    class="accordion-item"
    :data-open="open || undefined"
    :data-disabled="props.disabled || undefined"
    :data-accordion-errors="props.errors > 0 || undefined"
    :data-accordion-value="String(props.value)"
  >
    <div
      v-if="radio"
      :id="`${uid}-header`"
      class="accordion-header"
      role="radio"
      data-accordion-header
      :aria-checked="open"
      :aria-disabled="props.disabled || undefined"
      :aria-describedby="props.description ? `${uid}-description` : undefined"
      tabindex="-1"
      @click="onClick"
      @keydown="accordion.onHeaderKeydown"
      @keydown.space.prevent="onClick"
    >
      <span class="accordion-radio" aria-hidden="true" />
      <span class="accordion-text">
        <span class="accordion-title">{{ props.title }}</span>
        <span v-if="props.description" :id="`${uid}-description`" class="accordion-description">{{
          props.description
        }}</span>
      </span>
      <span v-if="props.aside || $slots.aside" class="accordion-aside"
        ><slot name="aside">{{ props.aside }}</slot></span
      >
    </div>
    <component :is="`h${accordion.props.headingLevel ?? 3}`" v-else class="accordion-heading">
      <button
        :id="`${uid}-header`"
        type="button"
        class="accordion-header"
        data-accordion-header
        :aria-expanded="open"
        :aria-controls="`${uid}-panel`"
        :disabled="props.disabled || undefined"
        :data-indicator="typeof indicator === 'string' ? indicator : 'custom'"
        @click="onClick"
        @keydown="accordion.onHeaderKeydown"
      >
        <Icon
          v-if="indicator === 'leading'"
          class="accordion-indicator"
          :data-turn="icons.turn || undefined"
          name="chevron_right"
          size="l"
        />
        <Icon v-if="props.icon" class="accordion-icon" :name="props.icon" size="m" />
        <span class="accordion-title">{{ props.title }}</span>
        <span v-if="props.meta !== undefined" class="accordion-meta">{{ props.meta }}</span>
        <span v-if="props.errors > 0" class="accordion-errors">
          <Icon name="error" size="s" filled />
          <span aria-hidden="true">{{ props.errors }}</span>
          <span class="accordion-sr">{{
            t("common.accordion.errors", { count: props.errors }, props.errors)
          }}</span>
        </span>
        <Icon
          v-if="indicator !== 'leading'"
          class="accordion-indicator"
          :data-turn="icons.turn || undefined"
          :name="open ? icons.open : icons.closed"
          size="l"
        />
      </button>
    </component>
    <div
      :id="`${uid}-panel`"
      class="accordion-panel"
      :role="radio ? undefined : 'region'"
      :aria-labelledby="radio ? undefined : `${uid}-header`"
      :inert="!open || undefined"
    >
      <div class="accordion-panel-inner">
        <div class="accordion-content"><slot /></div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss" src="../Accordion/Accordion.scss"></style>
