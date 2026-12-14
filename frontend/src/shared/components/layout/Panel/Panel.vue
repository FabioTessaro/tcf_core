<script setup lang="ts">
// Panel (06.05): a titled region of one page: a form section, a list, a
// chart. Header (44, 48 on phones) with an optional toggle, icon, title and
// count, and up to three icon actions plus "more"; a body (14 padding); an
// optional footer under a rule. Collapsed it keeps its header, count,
// summary and actions so the page still reads. A panel is not a card: it
// does not sit in grids of equal items, and the page's primary action never
// lives in its header. No panel inside a panel. On phones it runs full
// bleed with rules top and bottom; the header sticks while the body
// scrolls, and extra actions move into "more".
import { computed, getCurrentInstance, watch } from "vue";

import { usePersistedState, usePhone, useTexts } from "@shared/composables";
import { formatNumber } from "@shared/utils";

import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";
import Menu from "../../overlays/Menu/Menu.vue";
import type { MenuItem } from "../../overlays/Menu/Menu.types";

import type { PanelAction, PanelProps } from "./Panel.types";

const props = withDefaults(defineProps<PanelProps>(), {
  icon: undefined,
  count: undefined,
  actions: () => [],
  collapsible: false,
  collapsed: undefined,
  summary: undefined,
  subtle: false,
  headingLevel: 2,
  persist: undefined,
});

const emit = defineEmits<{
  "update:collapsed": [collapsed: boolean];
  action: [action: PanelAction];
}>();

defineSlots<{
  default?: () => unknown;
  footer?: () => unknown;
  /** Header tools beside the actions (a search field, a filter). */
  tools?: () => unknown;
}>();

const { t, locale } = useTexts(() => props.texts);
const number = (value: number) => formatNumber(value, locale.value);
const uid = `panel-${getCurrentInstance()?.uid ?? 0}`;
const phone = usePhone();

const state = usePersistedState(
  props.persist ? `panel:${props.persist}` : undefined,
  props.collapsed ?? false,
  { validate: (value): value is boolean => typeof value === "boolean" },
);
watch(
  () => props.collapsed,
  (value) => {
    if (value !== undefined) state.value = value;
  },
);
const collapsed = computed(() => props.collapsible && state.value);

function toggle(): void {
  state.value = !state.value;
  emit("update:collapsed", state.value);
}

const shownCount = computed(() => (phone.value ? 1 : 3));
const shown = computed(() =>
  props.actions.length > shownCount.value + 1 || (phone.value && props.actions.length > 1)
    ? props.actions.slice(0, shownCount.value)
    : props.actions,
);
const folded = computed(() => props.actions.slice(shown.value.length));
const moreItems = computed<MenuItem[]>(() =>
  folded.value.map((action) => ({
    key: action.key ?? action.label,
    label: action.label,
    icon: action.icon,
    disabled: action.disabled,
    disabledReason: action.disabledReason,
  })),
);

function run(action: PanelAction): void {
  action.run?.();
  emit("action", action);
}

function onMore(item: MenuItem): void {
  const action = folded.value.find((entry) => (entry.key ?? entry.label) === item.key);
  if (action) run(action);
}
</script>

<template>
  <section
    class="panel"
    :aria-labelledby="`${uid}-title`"
    :data-subtle="props.subtle || undefined"
    :data-collapsed="collapsed || undefined"
  >
    <header class="panel-header">
      <component :is="`h${props.headingLevel}`" class="panel-heading">
        <button
          v-if="props.collapsible"
          type="button"
          class="panel-toggle"
          :aria-expanded="!collapsed"
          :aria-controls="`${uid}-body`"
          @click="toggle"
        >
          <Icon class="panel-chevron" name="expand_more" size="l" />
          <Icon v-if="props.icon" class="panel-icon" :name="props.icon" size="m" />
          <span :id="`${uid}-title`" class="panel-title">{{ props.title }}</span>
          <span v-if="props.count !== undefined" class="panel-count">{{
            typeof props.count === "number" ? number(props.count) : props.count
          }}</span>
          <span v-if="collapsed && props.summary" class="panel-summary">{{ props.summary }}</span>
        </button>
        <span v-else class="panel-toggle" data-static>
          <Icon v-if="props.icon" class="panel-icon" :name="props.icon" size="m" />
          <span :id="`${uid}-title`" class="panel-title">{{ props.title }}</span>
          <span v-if="props.count !== undefined" class="panel-count">{{
            typeof props.count === "number" ? number(props.count) : props.count
          }}</span>
        </span>
      </component>
      <div v-if="$slots.tools || props.actions.length" class="panel-actions">
        <slot name="tools" />
        <Button
          v-for="action in shown"
          :key="action.key ?? action.label"
          :label="action.label"
          :icon="action.icon"
          icon-only
          fill="text"
          size="s"
          :disabled="action.disabled"
          :disabled-reason="action.disabledReason"
          @click="run(action)"
        />
        <Menu
          v-if="folded.length"
          :items="moreItems"
          :label="t('common.menu.moreLabel', { label: props.title })"
          placement="bottom-end"
          @select="onMore"
        >
          <template #trigger="{ props: trigger }">
            <Button
              v-bind="trigger"
              :label="t('common.menu.moreLabel', { label: props.title })"
              icon="more_vert"
              icon-only
              fill="text"
              size="s"
            />
          </template>
        </Menu>
      </div>
    </header>
    <div :id="`${uid}-body`" class="panel-collapse" :inert="collapsed || undefined">
      <div class="panel-collapse-inner">
        <div class="panel-body"><slot /></div>
        <footer v-if="$slots.footer" class="panel-footer"><slot name="footer" /></footer>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss" src="./Panel.scss"></style>
