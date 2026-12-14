<script setup lang="ts">
// Tiered menu (07.08): a menu whose rows open submenus, up to three tiers.
// Submenus open on hover (after 200; they close 300 after leaving) or →,
// 4 over their row at the same top, flipping left at the screen edge;
// ← or Escape closes one tier, Tab closes all. Choosing a row closes every
// tier. Static in a panel (inline) or a popup from its trigger. On phones
// each tier is a level of the sheet with a back row and the path.
//
// The tiers are the menu's own submenus (items with items); this name is
// the entry point the guide's catalogue lists.
import Menu from "../Menu/Menu.vue";
import type { MenuItem, MenuProps, MenuTriggerProps } from "../Menu/Menu.types";

import { useTexts } from "@shared/composables";

const props = withDefaults(defineProps<MenuProps>(), {
  subtitle: undefined,
  inline: false,
  open: false,
  placement: "bottom-start",
  matchWidth: false,
  anchor: undefined,
  point: undefined,
  returnFocus: undefined,
  focus: "menu",
  filter: false,
  multipleExpand: false,
  noSheet: false,
});
// Built-in texts of the shared components inside (FE-I18N-005).
useTexts(() => props.texts);

const emit = defineEmits<{
  "update:open": [open: boolean];
  select: [item: MenuItem];
  toggle: [item: MenuItem, checked: boolean];
}>();

defineSlots<{
  trigger?: (scope: { props: MenuTriggerProps; open: boolean }) => unknown;
}>();
</script>

<template>
  <Menu
    v-bind="props"
    @update:open="(open: boolean) => emit('update:open', open)"
    @select="(item: MenuItem) => emit('select', item)"
    @toggle="(item: MenuItem, checked: boolean) => emit('toggle', item, checked)"
  >
    <template v-if="$slots.trigger" #trigger="scope"
      ><slot name="trigger" v-bind="scope"
    /></template>
  </Menu>
</template>
