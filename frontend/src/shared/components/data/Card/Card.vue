<script setup lang="ts">
// Card (06.02): a self-contained item in a collection: a part, a document,
// a figure. Optional media, a mono eyebrow, the title (a heading, 14 / 600;
// 16 on phones), body and meta, actions with the primary on the right, and
// a footer under a rule. Borders, not shadows; at most one primary action.
// Outlined, filled or highlighted. A clickable card is one link on the
// title stretched over the card (hover darkens the border); only a "more"
// menu may sit inside it. The stat card is the one card with the 10° cut.
//
// Selection (06.02.2): a checkbox (several), radio (one) or tab (dense
// grids) at the top left, labelled by the title; selected cards get an
// accent border and a 3 px accent edge. Media cards show the checkbox on
// hover. In a CardGrid, once any card is selected every card shows its
// control; on phones a long-press starts selection mode and taps select.
import { computed, getCurrentInstance, inject } from "vue";
import { RouterLink } from "vue-router";

import { useLongPress } from "@shared/composables";

import { Icon } from "../../primitives/Icon";

import { cardGridKey, type CardProps } from "./Card.types";

const props = withDefaults(defineProps<CardProps>(), {
  title: undefined,
  eyebrow: undefined,
  variant: "outlined",
  to: undefined,
  href: undefined,
  headingLevel: 3,
  value: undefined,
  select: undefined,
  selected: undefined,
  name: undefined,
  media: false,
  stat: undefined,
  disabled: false,
});

const emit = defineEmits<{ "update:selected": [selected: boolean] }>();

defineSlots<{
  default?: () => unknown;
  media?: () => unknown;
  meta?: () => unknown;
  actions?: () => unknown;
  footer?: () => unknown;
  /** Beside the title: a "more" menu (stays clickable over the link). */
  menu?: () => unknown;
}>();

const uid = `card-${getCurrentInstance()?.uid ?? 0}`;
const grid = inject(cardGridKey, null);

// A media card is picked by its checkbox or radio over the image: a tab
// has nowhere to sit there, so a media card asked for one gets a checkbox.
const select = computed(() => {
  const kind = grid?.select.value ?? props.select;
  return props.media && kind === "tab" ? "checkbox" : kind;
});
const selected = computed(() =>
  grid && props.value !== undefined ? grid.isSelected(props.value) : Boolean(props.selected),
);
const mode = computed(() => grid?.mode.value ?? false);
const linked = computed(() => Boolean((props.to || props.href) && !props.disabled));

function toggle(): void {
  if (props.disabled) return;
  if (grid && props.value !== undefined) grid.toggle(props.value);
  else emit("update:selected", select.value === "radio" ? true : !selected.value);
}

// Phones: long-press starts selection mode; then taps select instead of opening.
const longPress = useLongPress(() => {
  if (grid && props.value !== undefined && select.value) grid.start(props.value);
});

function onClickCapture(event: MouseEvent): void {
  longPress.onClick(event);
  if (event.defaultPrevented) return;
  const target = event.target as HTMLElement;
  if (mode.value && select.value && !target.closest("input, button, [role='menu']")) {
    event.preventDefault();
    event.stopPropagation();
    toggle();
  }
}

const statTrend = computed(() =>
  props.stat?.trend === "down"
    ? "arrow_downward"
    : props.stat?.trend === "up"
      ? "arrow_upward"
      : undefined,
);
</script>

<template>
  <article
    class="card"
    :aria-labelledby="props.title ? `${uid}-title` : undefined"
    :data-variant="props.stat ? 'stat' : props.variant"
    :data-clickable="linked || undefined"
    :data-selectable="select || undefined"
    :data-selected="selected || undefined"
    :data-media="props.media || undefined"
    :data-mode="mode || undefined"
    :data-pressing="longPress.pressing.value || undefined"
    :data-disabled="props.disabled || undefined"
    @pointerdown="longPress.onPointerdown"
    @pointermove="longPress.onPointermove"
    @pointerup="longPress.onPointerup"
    @pointercancel="longPress.onPointercancel"
    @contextmenu="longPress.onContextmenu"
    @click.capture="onClickCapture"
  >
    <label v-if="select" class="card-select" :data-kind="select">
      <input
        class="card-select-input"
        :type="select === 'radio' ? 'radio' : 'checkbox'"
        :name="select === 'radio' ? (grid?.name ?? props.name) : undefined"
        :checked="selected"
        :disabled="props.disabled"
        :aria-labelledby="props.title ? `${uid}-title` : undefined"
        @change="toggle"
      />
      <span class="card-select-mark" aria-hidden="true">
        <Icon v-if="select !== 'radio' && selected" name="check" size="s" />
      </span>
    </label>

    <div v-if="$slots.media" class="card-media"><slot name="media" /></div>

    <div class="card-main">
      <template v-if="props.stat">
        <p class="card-stat-label">{{ props.stat.label }}</p>
        <p class="card-stat-value">{{ props.stat.value }}</p>
        <p v-if="props.stat.change" class="card-stat-change" :data-trend="props.stat.trend">
          <Icon v-if="statTrend" :name="statTrend" size="s" />
          <span>{{ props.stat.change }}</span>
        </p>
      </template>
      <div v-if="props.eyebrow || props.title" class="card-head">
        <div class="card-titles">
          <p v-if="props.eyebrow" class="card-eyebrow">{{ props.eyebrow }}</p>
          <component
            :is="`h${props.headingLevel}`"
            v-if="props.title"
            :id="`${uid}-title`"
            class="card-title"
          >
            <RouterLink v-if="linked && props.to" class="card-link" :to="props.to">{{
              props.title
            }}</RouterLink>
            <a v-else-if="linked" class="card-link" :href="props.href">{{ props.title }}</a>
            <template v-else>{{ props.title }}</template>
          </component>
        </div>
        <div v-if="$slots.menu" class="card-menu"><slot name="menu" /></div>
        <Icon v-else-if="linked" class="card-chevron" name="chevron_right" size="m" />
      </div>
      <div v-if="$slots.default" class="card-body"><slot /></div>
      <div v-if="$slots.meta" class="card-meta"><slot name="meta" /></div>
      <div v-if="$slots.actions" class="card-actions"><slot name="actions" /></div>
    </div>

    <footer v-if="$slots.footer" class="card-footer"><slot name="footer" /></footer>
  </article>
</template>

<style scoped lang="scss" src="./Card.scss"></style>
