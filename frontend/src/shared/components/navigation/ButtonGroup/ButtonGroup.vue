<script setup lang="ts">
// Button group (04.01.6): related commands joined edge to edge into one
// row. Items run and spring back: no selected state (a select button holds
// a value). All share size and fill; outlined borders overlap by 1 px into
// one rectangle; a primary group keeps 1 px gaps and cuts only its last
// item. One tab stop, the arrow keys move between items (roving tabindex).
// When the row outgrows its space the last items fold into More (a menu;
// a bottom sheet on phones, where about three stay visible).
import { computed, nextTick, ref, watch } from "vue";

import { useOverflow, usePhone, useRovingFocus, useTexts } from "@shared/composables";
import { tokenPx } from "@shared/utils";

import { Button } from "../../primitives/Button";
import Menu from "../../overlays/Menu/Menu.vue";
import type { MenuItem } from "../../overlays/Menu/Menu.types";

import type { ButtonGroupItem, ButtonGroupProps } from "./ButtonGroup.types";

const props = withDefaults(defineProps<ButtonGroupProps>(), {
  variant: "outlined",
  size: "m",
  max: undefined,
  fullWidth: false,
});

const emit = defineEmits<{ run: [item: ButtonGroupItem] }>();

const { t } = useTexts(() => props.texts);
const phone = usePhone();
const root = ref<HTMLElement>();
const moreOpen = ref(false);

const roving = useRovingFocus(root, { selector: "[data-roving]:not([data-folded])" });

// A cap (max, about three on phones) folds items whatever the room.
const cap = computed(() => props.max ?? (phone.value ? 3 : Number.POSITIVE_INFINITY));

const overflow = useOverflow(root, {
  items: () => [...(root.value?.querySelectorAll<HTMLElement>("[data-group-item]") ?? [])],
  // The More button's own width once it is there (it follows the size).
  reserve: () =>
    root.value?.querySelector(".button-group-more")?.getBoundingClientRect().width ||
    tokenPx("--density-control-height", 36),
  gap: () => (props.variant === "primary" ? 1 : -1),
  max: () => cap.value,
});

const limit = computed(() => Math.min(cap.value, overflow.visible.value));
// The group asks for the width its items want (capped at 100 %), so it
// grows back when room returns, or the cap rises, and folded items come out
// again: folded items leave the flow, and without it the group would stay as
// narrow as what it shows.
const widthStyle = computed(() =>
  props.fullWidth || overflow.wanted.value === undefined
    ? undefined
    : { width: `${overflow.wanted.value}px` },
);
const folded = computed(() =>
  limit.value < props.items.length ? props.items.slice(limit.value) : [],
);
const moreItems = computed<MenuItem[]>(() =>
  folded.value.map((item) => ({
    key: item.key ?? item.label,
    label: item.label,
    icon: item.icon,
    disabled: item.disabled,
    disabledReason: item.disabledReason,
    shortcut: item.shortcut,
  })),
);

watch(
  [() => props.items, cap, () => props.size, () => props.variant],
  () => void nextTick(overflow.update),
  { deep: true },
);

const fill = computed(() =>
  props.variant === "subtle" ? "text" : props.variant === "outlined" ? "outlined" : "solid",
);
const severity = computed(() =>
  props.variant === "primary" ? "primary" : props.variant === "contrast" ? "contrast" : "secondary",
);

function run(item: ButtonGroupItem): void {
  if (item.disabled) return;
  item.run?.();
  emit("run", item);
}

function onMore(choice: MenuItem): void {
  const item = folded.value.find((entry) => (entry.key ?? entry.label) === choice.key);
  if (item) run(item);
}

function isLastShown(index: number): boolean {
  return folded.value.length === 0 && index === props.items.length - 1;
}
</script>

<template>
  <div
    ref="root"
    class="button-group"
    role="group"
    :aria-label="props.label"
    :data-variant="props.variant"
    :data-full-width="props.fullWidth || undefined"
    :style="widthStyle"
    @keydown="roving.onKeydown"
    @focusin="roving.onFocusin"
  >
    <Button
      v-for="(item, index) in props.items"
      :key="item.key ?? item.label"
      class="button-group-item"
      data-group-item
      data-roving
      :data-folded="index >= limit || undefined"
      :aria-hidden="index >= limit || undefined"
      :label="item.label"
      :icon="item.icon"
      :icon-only="item.iconOnly"
      :severity="severity"
      :fill="fill"
      :size="props.size"
      :cut="props.variant === 'primary' && isLastShown(index) && !item.iconOnly"
      :disabled="item.disabled"
      :disabled-reason="item.disabledReason"
      :shortcut="item.shortcut"
      :full-width="props.fullWidth"
      @click="run(item)"
    />
    <Menu
      v-if="folded.length"
      v-model:open="moreOpen"
      :items="moreItems"
      :label="t('common.menu.moreLabel', { label: props.label })"
      placement="bottom-end"
      @select="onMore"
    >
      <template #trigger="{ props: trigger }">
        <Button
          v-bind="trigger"
          class="button-group-item button-group-more"
          data-roving
          :label="t('common.menu.moreLabel', { label: props.label })"
          icon="more_horiz"
          icon-only
          :severity="severity"
          :fill="fill"
          :size="props.size"
        />
      </template>
    </Menu>
  </div>
</template>

<style scoped lang="scss" src="./ButtonGroup.scss"></style>
