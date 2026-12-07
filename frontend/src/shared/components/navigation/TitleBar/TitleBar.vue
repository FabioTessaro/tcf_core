<script setup lang="ts">
// Title bar (07.09): the bar at the top of every phone screen, 44 high, a
// header landmark whose title is the screen's h1. One leading button (menu,
// back or close), a one-line title (16 / 600, ending in "…") and up to two
// trailing actions, the rest in More; a 1 px rule below. Variants: section
// (a root page), detail (back says where it goes: "Back to Parts"), task
// (close discards, the primary is a text button on the right), selection
// (the contrast fill; the count is announced) and search (the field takes
// the title's place and focus). Icon buttons are 36 visible, 44 to touch.
// Padding 4, or 12 without a leading button. Sticky at the top.
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { announce } from "@shared/composables";

import { Button } from "../../primitives/Button";
import Menu from "../../overlays/Menu/Menu.vue";
import type { MenuItem } from "../../overlays/Menu/Menu.types";

import type { TitleBarAction, TitleBarProps } from "./TitleBar.types";

const props = withDefaults(defineProps<TitleBarProps>(), {
  variant: "section",
  leading: undefined,
  title: undefined,
  subtitle: undefined,
  backLabel: undefined,
  actions: () => [],
  doneLabel: undefined,
  count: 0,
  query: "",
  searchLabel: undefined,
});

const emit = defineEmits<{
  menu: [];
  back: [];
  close: [];
  done: [];
  "update:query": [query: string];
  submit: [query: string];
}>();

defineSlots<{
  /** Replaces the title (a brand on the start screen). */
  title?: () => unknown;
  /** After the actions: an avatar, a status. */
  end?: () => unknown;
}>();

const { t } = useI18n();
const search = ref<HTMLInputElement>();

const leading = computed(() => {
  if (props.leading) return props.leading;
  if (props.variant === "detail" || props.variant === "search") return "back";
  if (props.variant === "task" || props.variant === "selection") return "close";
  return "none";
});

const leadingLabel = computed(() => {
  if (leading.value === "menu") return t("common.menuBar.open");
  if (leading.value === "back")
    return props.backLabel
      ? t("common.menu.back", { label: props.backLabel })
      : t("common.titleBar.back");
  return props.variant === "selection" ? t("common.selection.clear") : t("common.close");
});

const leadingIcon = computed(() =>
  leading.value === "menu" ? "menu" : leading.value === "back" ? "arrow_back" : "close",
);

function onLeading(): void {
  if (leading.value === "menu") emit("menu");
  else if (leading.value === "back") emit("back");
  else emit("close");
}

const keyOf = (action: TitleBarAction) => action.key ?? action.label;
const trailing = computed(() => (props.variant === "task" ? [] : props.actions));
const shown = computed(() =>
  trailing.value.length > 2 ? trailing.value.slice(0, 1) : trailing.value,
);
const folded = computed<MenuItem[]>(() =>
  trailing.value.length > 2
    ? trailing.value.slice(1).map((action) => ({
        key: keyOf(action),
        label: action.label,
        icon: action.icon,
        disabled: action.disabled,
        run: action.run,
      }))
    : [],
);

watch(
  () => (props.variant === "selection" ? props.count : undefined),
  (count) => {
    if (count !== undefined) announce(t("common.selection.count", { count }, count));
  },
);

onMounted(() => {
  if (props.variant === "search") void nextTick(() => search.value?.focus());
});
</script>

<template>
  <header
    class="title-bar"
    :data-variant="props.variant"
    :data-leading="leading !== 'none' || undefined"
  >
    <Button
      v-if="leading !== 'none'"
      class="title-bar-leading"
      :label="leadingLabel"
      :icon="leadingIcon"
      icon-only
      fill="text"
      :aria-haspopup="leading === 'menu' ? 'dialog' : undefined"
      @click="onLeading"
    />

    <form
      v-if="props.variant === 'search'"
      class="title-bar-search"
      role="search"
      @submit.prevent="emit('submit', props.query)"
    >
      <input
        ref="search"
        class="title-bar-field"
        type="search"
        enterkeyhint="search"
        :aria-label="props.searchLabel ?? props.title"
        :placeholder="props.searchLabel ?? props.title"
        :value="props.query"
        @input="emit('update:query', ($event.target as HTMLInputElement).value)"
      />
    </form>
    <div v-else class="title-bar-title">
      <slot name="title">
        <h1 class="title-bar-heading">
          <template v-if="props.variant === 'selection'">
            {{ t("common.selection.count", { count: props.count }, props.count) }}
          </template>
          <template v-else>
            {{ props.title
            }}<span v-if="props.subtitle" class="title-bar-subtitle"> · {{ props.subtitle }}</span>
          </template>
        </h1>
      </slot>
    </div>

    <div class="title-bar-end">
      <Button
        v-for="action in shown"
        :key="keyOf(action)"
        :label="action.label"
        :icon="action.icon"
        icon-only
        fill="text"
        :disabled="action.disabled"
        @click="action.run?.()"
      />
      <Menu
        v-if="folded.length"
        :items="folded"
        :label="t('common.menu.more')"
        placement="bottom-end"
      >
        <template #trigger="{ props: trigger }">
          <Button
            v-bind="trigger"
            :label="t('common.menu.more')"
            icon="more_vert"
            icon-only
            fill="text"
          />
        </template>
      </Menu>
      <slot name="end" />
      <Button
        v-if="props.variant === 'task'"
        class="title-bar-done"
        :label="props.doneLabel ?? t('common.titleBar.done')"
        :disabled="props.doneDisabled"
        fill="text"
        :cut="false"
        @click="emit('done')"
      />
    </div>
  </header>
</template>

<style scoped lang="scss" src="./TitleBar.scss"></style>
