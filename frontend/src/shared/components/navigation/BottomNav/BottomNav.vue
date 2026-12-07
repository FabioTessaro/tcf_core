<script setup lang="ts">
// Bottom navigation (07.07.6): the phone's top-level destinations,
// 56 high on the surface with a hairline above, up to four items with a 24
// icon over a 10 / 600 label; the current one in accent with a 2 px bar on
// top (aria-current="page"). Past four, the fourth slot is More: a sheet of
// the rest (the current destination there lights More). A nav landmark;
// Tab goes through the items. It hides with the on-screen keyboard, and
// optionally while scrolling down. Safe-area padding below.
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";

import { useHideOnScroll, useKeyboardOpen } from "@shared/composables";

import { Badge } from "../../primitives/Badge";
import { Icon } from "../../primitives/Icon";
import Menu from "../../overlays/Menu/Menu.vue";
import type { MenuItem } from "../../overlays/Menu/Menu.types";
import { holdsCurrent, navKey, navTarget, type NavLink } from "../nav-link";

import type { BottomNavProps } from "./BottomNav.types";

const props = withDefaults(defineProps<BottomNavProps>(), { current: undefined });

const emit = defineEmits<{ navigate: [link: NavLink] }>();

const { t } = useI18n();
const max = 4;
const keyboard = useKeyboardOpen();
const scrolled = useHideOnScroll();
const hidden = computed(() => keyboard.value || (props.hideOnScroll && scrolled.value));

const overflows = computed(() => props.items.length > max);
const shown = computed(() => (overflows.value ? props.items.slice(0, max - 1) : props.items));
const rest = computed(() => (overflows.value ? props.items.slice(max - 1) : []));
const moreCurrent = computed(() => rest.value.some((link) => holdsCurrent(link, props.current)));
const moreOpen = ref(false);

const moreItems = computed<MenuItem[]>(() =>
  rest.value.map((link) => ({
    key: navKey(link),
    label: link.label,
    icon: link.icon,
    badge: link.badge,
    disabled: link.disabled,
    current: holdsCurrent(link, props.current),
    to: link.to,
    href: link.href,
  })),
);

function onMore(item: MenuItem): void {
  const link = rest.value.find((entry) => navKey(entry) === item.key);
  if (link) emit("navigate", link);
}
</script>

<template>
  <nav class="bottom-nav" :aria-label="props.label" :data-hidden="hidden || undefined">
    <ul class="bottom-nav-list">
      <li v-for="link in shown" :key="navKey(link)" class="bottom-nav-entry">
        <component
          :is="navTarget(link).is"
          v-bind="navTarget(link).attrs"
          class="bottom-nav-item"
          :aria-current="holdsCurrent(link, props.current) ? 'page' : undefined"
          @click="!link.disabled && emit('navigate', link)"
        >
          <span class="bottom-nav-icon">
            <Icon v-if="link.icon" :name="link.icon" size="l" />
            <Badge
              v-if="link.badge || link.dot"
              class="bottom-nav-badge"
              :kind="link.badge ? 'count' : 'dot'"
              :count="link.badge"
              tone="danger"
            />
          </span>
          <span class="bottom-nav-label">{{ link.label }}</span>
        </component>
      </li>
      <li v-if="overflows" class="bottom-nav-entry">
        <Menu
          v-model:open="moreOpen"
          :items="moreItems"
          :label="t('common.menu.more')"
          placement="top-end"
          @select="onMore"
        >
          <template #trigger="{ props: trigger }">
            <button
              v-bind="trigger"
              type="button"
              class="bottom-nav-item"
              :data-current="moreCurrent || undefined"
            >
              <span class="bottom-nav-icon"><Icon name="more_horiz" size="l" /></span>
              <span class="bottom-nav-label">{{ t("common.menu.more") }}</span>
            </button>
          </template>
        </Menu>
      </li>
    </ul>
  </nav>
</template>

<style scoped lang="scss" src="./BottomNav.scss"></style>
