<script setup lang="ts">
// One level of the side bar's links (07.07.1, 07.07.5): rows 30 (phones 44)
// with an 18 icon, the label and a badge; the current row on accent-subtle
// with a 2 px accent edge (aria-current="page"). A row with children is a
// disclosure button (aria-expanded, aria-controls) whose list opens under
// it (200, the chevron turns), indented 26 per level (phones 20), three
// levels at most. Up to two hover actions, 16 icons that fade in (80) on
// hover and focus; on phones a long-press opens them in a sheet. In the
// rail only icons show (labels as tooltips) and children open in a flyout.
import { computed, inject } from "vue";

import { useTexts } from "@shared/composables";
import { vTooltip } from "@shared/directives";

import { Badge } from "../../primitives/Badge";
import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";
import Menu from "../../overlays/Menu/Menu.vue";
import type { MenuItem } from "../../overlays/Menu/Menu.types";
import { holdsCurrent, navKey, navTarget } from "../nav-link";

import { sideBarKey } from "./side-bar-context";
import type { SideBarLink } from "./SideBar.types";

defineOptions({ name: "SideBarTree" });

const props = defineProps<{ links: readonly SideBarLink[]; level: number; id?: string }>();

const context = inject(sideBarKey);
if (!context) throw new Error("SideBarTree is used inside SideBar.");
const { t } = useTexts();

const rail = computed(() => context.rail.value && props.level === 1);
const current = computed(() => context.current.value);
const childId = (link: SideBarLink) => `${context.uid}-${navKey(link).replace(/\W+/g, "-")}`;

function toMenu(links: readonly SideBarLink[]): MenuItem[] {
  return links.map((link) => ({
    key: navKey(link),
    label: link.label,
    icon: link.icon,
    badge: link.badge,
    disabled: link.disabled,
    current: navKey(link) === current.value,
    to: link.to,
    href: link.href,
    items: link.items?.length ? toMenu(link.items) : undefined,
  }));
}

function find(links: readonly SideBarLink[], key: string): SideBarLink | undefined {
  for (const link of links) {
    if (navKey(link) === key) return link;
    const inner = find(link.items ?? [], key);
    if (inner) return inner;
  }
  return undefined;
}

function onFlyout(item: MenuItem): void {
  const link = item.key ? find(props.links, item.key) : undefined;
  if (link) context?.navigate(link);
}
</script>

<template>
  <ul :id="props.id" class="side-bar-list" :data-level="props.level">
    <li v-for="link in props.links" :key="navKey(link)" class="side-bar-entry">
      <!-- The rail: a flyout for children, an icon link otherwise. -->
      <Menu
        v-if="rail && link.items?.length"
        :items="toMenu(link.items)"
        :label="link.label"
        placement="right-start"
        @select="onFlyout"
      >
        <template #trigger="{ props: trigger }">
          <button
            v-tooltip="{ text: link.label, placement: 'right' }"
            v-bind="trigger"
            type="button"
            class="side-bar-row"
            :aria-label="link.label"
            :data-current="holdsCurrent(link, current) || undefined"
          >
            <Icon
              v-if="link.icon"
              class="side-bar-icon"
              :name="link.icon"
              :size="rail ? 'l' : 'm'"
            />
            <Badge
              v-if="link.badge || link.dot"
              class="side-bar-rail-badge"
              kind="dot"
              tone="danger"
            />
          </button>
        </template>
      </Menu>

      <button
        v-else-if="link.items?.length"
        type="button"
        class="side-bar-row"
        :aria-expanded="context.isOpen(navKey(link))"
        :aria-controls="childId(link)"
        :data-holds-current="holdsCurrent(link, current) || undefined"
        @click="context.toggle(navKey(link))"
      >
        <Icon v-if="link.icon" class="side-bar-icon" :name="link.icon" :size="rail ? 'l' : 'm'" />
        <span class="side-bar-label">{{ link.label }}</span>
        <Badge v-if="link.badge" :count="link.badge" kind="count" />
        <Icon class="side-bar-chevron" name="expand_more" size="m" />
      </button>

      <div
        v-else
        class="side-bar-item"
        :data-actions="link.actions?.length ? navKey(link) : undefined"
      >
        <component
          :is="navTarget(link).is"
          v-bind="navTarget(link).attrs"
          v-tooltip="rail ? { text: link.label, placement: 'right' } : undefined"
          class="side-bar-row"
          :aria-label="rail ? link.label : undefined"
          :aria-current="navKey(link) === current ? 'page' : undefined"
          @click="!link.disabled && context.navigate(link)"
        >
          <Icon v-if="link.icon" class="side-bar-icon" :name="link.icon" :size="rail ? 'l' : 'm'" />
          <span v-if="!rail" class="side-bar-label">{{ link.label }}</span>
          <Badge v-if="link.badge && !rail" :count="link.badge" kind="count" />
          <Badge
            v-else-if="link.dot || (rail && link.badge)"
            class="side-bar-rail-badge"
            kind="dot"
            tone="danger"
          />
        </component>
        <span v-if="link.actions?.length && !rail && !context.phone.value" class="side-bar-actions">
          <Button
            v-for="action in link.actions.slice(0, 2)"
            :key="action.key ?? action.label"
            :label="t('common.sideBar.action', { action: action.label, label: link.label })"
            :icon="action.icon"
            icon-only
            fill="text"
            size="s"
            @click="context.act(action, link)"
          />
        </span>
      </div>

      <div
        v-if="!rail && link.items?.length && props.level < 3"
        class="side-bar-children"
        :data-open="context.isOpen(navKey(link)) || undefined"
        :inert="!context.isOpen(navKey(link)) || undefined"
      >
        <SideBarTree :id="childId(link)" :links="link.items" :level="props.level + 1" />
      </div>
    </li>
  </ul>
</template>

<style scoped lang="scss" src="./SideBar.scss"></style>
