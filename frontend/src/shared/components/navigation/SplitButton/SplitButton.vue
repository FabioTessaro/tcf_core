<script setup lang="ts">
// Split button (04.03): two buttons in one shape. The main part runs the
// most likely action; the toggle (a chevron, as wide as the button is high)
// opens the alternatives, right-aligned under the whole button and at least
// as wide, flipping up at the bottom; on phones a bottom sheet titled with
// the action. Square by default (no cut); slanted puts the 10° end on the
// toggle. Severity, fill and size follow Button; a divider inset 6 joins
// the halves. Each half has its own hover, press and disabled state; while
// loading both are blocked. Two tab stops: the toggle has
// aria-haspopup="menu" and aria-expanded; Enter, Space or ↓ open the menu
// on its first row, Escape closes it back to the toggle.
import { computed, ref } from "vue";

import { Button } from "../../primitives/Button";
import Menu from "../../overlays/Menu/Menu.vue";
import type { MenuItem } from "../../overlays/Menu/Menu.types";

import { useTexts } from "@shared/composables";
import type { SplitButtonProps } from "./SplitButton.types";

const props = withDefaults(defineProps<SplitButtonProps>(), {
  menuLabel: undefined,
  icon: undefined,
  iconOnly: false,
  severity: "secondary",
  fill: "outlined",
  size: "m",
  slanted: false,
  disabled: false,
  mainDisabled: false,
  menuDisabled: false,
  disabledReason: undefined,
  loading: false,
});

const emit = defineEmits<{
  /** The main action. */
  click: [event: MouseEvent];
  /** An alternative was chosen. */
  select: [item: MenuItem];
}>();

const { t } = useTexts(() => props.texts);
const root = ref<HTMLElement>();
const open = ref(false);

const toggleLabel = computed(
  () => props.menuLabel ?? t("common.menu.moreLabel", { label: props.label }),
);
const slanted = computed(
  () =>
    props.slanted &&
    props.severity === "primary" &&
    (props.fill === "solid" || props.fill === "outlined"),
);
</script>

<template>
  <div
    ref="root"
    class="split-button"
    :data-fill="props.fill"
    :data-severity="props.severity"
    :data-size="props.size"
    :data-slanted="slanted || undefined"
  >
    <Button
      class="split-button-main"
      :label="props.label"
      :icon="props.icon"
      :icon-only="props.iconOnly"
      :severity="props.severity"
      :fill="props.fill"
      :size="props.size"
      :cut="false"
      :disabled="props.disabled || props.mainDisabled"
      :disabled-reason="props.disabledReason"
      :loading="props.loading"
      @click="(event: MouseEvent) => emit('click', event)"
    />
    <span class="split-button-divider" aria-hidden="true" />
    <Menu
      v-model:open="open"
      :items="props.items"
      :label="props.label"
      :anchor="root"
      placement="bottom-end"
      match-width
      @select="(item: MenuItem) => emit('select', item)"
    >
      <template #trigger="{ props: trigger }">
        <Button
          v-bind="trigger"
          class="split-button-toggle"
          :label="toggleLabel"
          icon="expand_more"
          icon-only
          :severity="props.severity"
          :fill="props.fill"
          :size="props.size"
          :cut="slanted"
          :disabled="props.disabled || props.menuDisabled || props.loading"
        />
      </template>
    </Menu>
  </div>
</template>

<style scoped lang="scss" src="./SplitButton.scss"></style>
