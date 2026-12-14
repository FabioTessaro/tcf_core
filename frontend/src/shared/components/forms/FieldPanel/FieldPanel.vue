<script setup lang="ts">
// The panel a field opens (05.19, 05.20, 05.24, 05.28.2): it drops from the
// field (160, enter, 4 px; closes in 120), at least as wide as it, flipping
// up near the bottom and shifting at the edges. It does not take focus: the
// field keeps it and drives the panel (a listbox with
// aria-activedescendant). A press outside or Escape closes it. On phones it
// rises as a bottom sheet with the field's label as its title (280 in, 200
// out), unless it is a suggestion list, which stays under the field.
import { computed, ref, watch } from "vue";

import {
  provideLayer,
  useDismiss,
  useFloating,
  useLayerTarget,
  usePhone,
  useTexts,
} from "@shared/composables";
import { tokenPx } from "@shared/utils";

import { BottomSheet } from "../../overlays/BottomSheet";

import type { FieldPanelProps } from "./FieldPanel.types";

const props = withDefaults(defineProps<FieldPanelProps>(), {
  title: undefined,
  sheet: true,
  matchWidth: true,
  wide: false,
  step: undefined,
  id: undefined,
  role: undefined,
  label: undefined,
});
// Built-in texts of the shared components inside (FE-I18N-005).
useTexts(() => props.texts);

const emit = defineEmits<{
  "update:open": [open: boolean];
  dismiss: [reason: "escape" | "outside"];
}>();

defineSlots<{
  default?: () => unknown;
  /** Phones: the sheet's footer (Done). */
  footer?: () => unknown;
}>();

const phone = usePhone();
const teleportTo = useLayerTarget();
const panel = ref<HTMLElement>();
provideLayer(panel);

const asSheet = computed(() => phone.value && props.sheet);
const floating = computed(() => props.open && !asSheet.value);
const anchor = computed(() => props.anchor);

useFloating(anchor, panel, floating, {
  placement: "bottom-start",
  offset: () => tokenPx("--space-1", 4),
  matchWidth: props.matchWidth,
});

const dismiss = useDismiss(
  panel,
  (reason) => {
    emit("dismiss", reason);
    emit("update:open", false);
  },
  { trigger: anchor },
);

watch(
  floating,
  (open) => {
    if (open) dismiss.activate();
    else dismiss.deactivate();
  },
  { immediate: true },
);

defineExpose({ panel });
</script>

<template>
  <Teleport v-if="!asSheet" :to="teleportTo">
    <Transition name="field-panel">
      <div
        v-if="floating"
        :id="props.id"
        ref="panel"
        class="field-panel"
        :data-wide="props.wide || undefined"
        :role="props.role"
        :aria-label="props.role ? props.label : undefined"
      >
        <slot />
      </div>
    </Transition>
  </Teleport>
  <BottomSheet
    v-else
    :open="props.open"
    :title="props.title ?? ''"
    closable
    :step="props.step"
    @update:open="(open: boolean) => !open && emit('update:open', false)"
  >
    <div :id="props.id" class="field-panel-sheet">
      <slot />
    </div>
    <template v-if="$slots.footer" #footer><slot name="footer" /></template>
  </BottomSheet>
</template>

<style scoped lang="scss" src="./FieldPanel.scss"></style>
