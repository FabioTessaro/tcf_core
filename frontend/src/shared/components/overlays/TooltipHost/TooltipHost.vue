<script setup lang="ts">
// The app's one tooltip (08.07), drawn for the target v-tooltip shows:
// 6 · 10 padding, 12 / 16 on ink, wrapping at 240 (200 on phones), an arrow
// 5 deep kept centred on the target, 8 from it. Top by default, flipping to
// stay in view. The shortcut shows as small key chips, not on touch.
// Screen readers read the text from the target's description (v-tooltip),
// so this bubble is hidden from them. Mounted once at the app root.
import { computed, ref } from "vue";

import { KeyboardKey } from "@shared/components/primitives";
import { layerOf, useFloating, useTexts } from "@shared/composables";
import { tooltipState } from "@shared/directives";
import { tokenPx } from "@shared/utils";

import type { TooltipHostProps } from "./TooltipHost.types";

const props = defineProps<TooltipHostProps>();

// The shortcut keys' names (FE-I18N-005).
useTexts(() => props.texts);

const bubble = ref<HTMLElement>();
const tip = ref<HTMLElement>();
const target = computed(() => tooltipState.target);
const open = computed(() => Boolean(tooltipState.target && tooltipState.options));
const teleportTo = computed(() => (target.value ? layerOf(target.value) : "body"));

const { placement } = useFloating(target, bubble, open, {
  placement: () => tooltipState.options?.placement ?? "top",
  offset: () => tokenPx("--space-2", 8),
  arrow: tip,
});

// The side the bubble ended on (after flipping), for the arrow.
const side = computed(() => placement.value.split("-")[0]);
</script>

<template>
  <Teleport :to="teleportTo">
    <Transition name="tooltip-fade">
      <div
        v-if="open && tooltipState.options"
        ref="bubble"
        class="tooltip"
        :data-side="side"
        aria-hidden="true"
      >
        <span class="tooltip-text">{{ tooltipState.options.text }}</span>
        <KeyboardKey
          v-if="tooltipState.options.shortcut?.length && !tooltipState.touch"
          class="tooltip-keys"
          :keys="tooltipState.options.shortcut"
          size="s"
        />
        <span ref="tip" class="tooltip-arrow" />
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss" src="./TooltipHost.scss"></style>
