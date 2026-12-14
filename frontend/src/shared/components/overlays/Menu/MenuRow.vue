<script setup lang="ts">
// One row of a menu (07.05): an action or link, a check or radio option, or
// the header of an expandable group. 32 high (44 on phones), 13 text, an 18
// icon; a description as a second line; a badge and the shortcut on the
// right; a chevron for a submenu. Disabled rows stay focusable
// (aria-disabled) and explain why in a tooltip.
import { computed } from "vue";
import { RouterLink } from "vue-router";

import { vRipple, vTooltip } from "@shared/directives";

import { Badge } from "../../primitives/Badge";
import { Icon } from "../../primitives/Icon";
import { KeyboardKey } from "../../primitives/KeyboardKey";

import type { MenuItem } from "./Menu.types";
import { hasSubmenu, kindOf } from "./menu-model";

const props = defineProps<{
  item: MenuItem;
  id: string;
  /** Submenu shown, or expandable group open. */
  expanded?: boolean;
  /** The id of what the row opens (group rows). */
  controls?: string;
}>();

const emit = defineEmits<{
  activate: [event: MouseEvent];
  hover: [event: PointerEvent];
}>();

const kind = computed(() => kindOf(props.item));
const submenu = computed(() => hasSubmenu(props.item));
const group = computed(() => kind.value === "group");
const link = computed(
  () =>
    kind.value === "item" &&
    !submenu.value &&
    !props.item.disabled &&
    (props.item.to || props.item.href),
);

const role = computed(() => {
  if (kind.value === "checkbox") return "menuitemcheckbox";
  if (kind.value === "radio") return "menuitemradio";
  return "menuitem";
});

const tag = computed(() => {
  if (link.value && props.item.to) return RouterLink;
  if (link.value) return "a";
  return "div";
});

const target = computed(() => {
  if (!link.value) return {};
  if (props.item.to) return { to: props.item.to };
  return {
    href: props.item.href,
    target: props.item.target,
    rel: props.item.target === "_blank" ? "noopener noreferrer" : undefined,
  };
});

const descriptionId = computed(() =>
  props.item.description ? `${props.id}-description` : undefined,
);
const tooltip = computed(() =>
  props.item.disabled && props.item.disabledReason
    ? { text: props.item.disabledReason, placement: "right" as const }
    : null,
);
</script>

<template>
  <li role="none" class="menu-row-item">
    <component
      :is="tag"
      :id="props.id"
      v-ripple
      v-tooltip="tooltip"
      v-bind="target"
      class="menu-row"
      :role="role"
      tabindex="-1"
      data-menu-entry
      :data-kind="kind"
      :data-danger="props.item.danger || undefined"
      :data-current="props.item.current || undefined"
      :data-group="group || undefined"
      :aria-checked="
        kind === 'checkbox' || kind === 'radio' ? Boolean(props.item.checked) : undefined
      "
      :aria-current="props.item.current ? (link ? 'page' : 'true') : undefined"
      :aria-disabled="props.item.disabled || undefined"
      :aria-haspopup="submenu ? 'menu' : undefined"
      :aria-expanded="submenu || group ? Boolean(props.expanded) : undefined"
      :aria-controls="props.controls"
      :aria-describedby="descriptionId"
      @click="emit('activate', $event)"
      @pointerenter="emit('hover', $event)"
    >
      <span v-if="kind === 'checkbox'" class="menu-row-check" aria-hidden="true">
        <Icon v-if="props.item.checked" name="check" size="s" />
      </span>
      <span v-else-if="kind === 'radio'" class="menu-row-radio" aria-hidden="true" />
      <Icon v-if="props.item.icon" class="menu-row-icon" :name="props.item.icon" size="m" />
      <span class="menu-row-text">
        <span class="menu-row-label">{{ props.item.label }}</span>
        <span v-if="props.item.description" :id="descriptionId" class="menu-row-description">{{
          props.item.description
        }}</span>
      </span>
      <Badge
        v-if="props.item.badge !== undefined"
        class="menu-row-badge"
        :count="props.item.badge"
        tone="accent"
      />
      <KeyboardKey
        v-if="props.item.shortcut?.length"
        class="menu-row-shortcut"
        :keys="props.item.shortcut"
        size="s"
      />
      <Icon v-if="submenu" class="menu-row-chevron" name="chevron_right" size="m" />
      <Icon v-else-if="group" class="menu-row-chevron" name="expand_more" size="m" />
    </component>
  </li>
</template>

<style scoped lang="scss" src="./Menu.scss"></style>
