<script setup lang="ts">
// Badge (03.03): a marker that something needs attention, or how many. Inline
// next to a label, or, with a default slot (an icon, an avatar), on the
// slot's top-right corner (overlay badge) with a ring in the surface colour.
// Counts cap at 99+; the dot is a slanted square, never a circle.
import { computed, getCurrentInstance, useSlots, watch } from "vue";

import { announce as speak, useTexts } from "@shared/composables";
import { formatNumber } from "@shared/utils";

import type { BadgeProps } from "./Badge.types";

const props = withDefaults(defineProps<BadgeProps>(), {
  kind: "count",
  count: 0,
  max: 99,
  tone: undefined,
  label: undefined,
  announce: false,
});

const slots = useSlots();
const { t, locale } = useTexts(() => props.texts);
const uid = `badge-${getCurrentInstance()?.uid ?? 0}`;

const overlay = computed(() => Boolean(slots.default));
const tone = computed(() => props.tone ?? (overlay.value ? "danger" : "neutral"));
const text = computed(() =>
  props.count > props.max
    ? t("common.badge.overflow", { max: props.max })
    : formatNumber(props.count, locale.value),
);

watch(
  () => props.label,
  (label) => {
    if (props.announce && label) speak(label, { key: uid, interval: 60_000 });
  },
);
</script>

<template>
  <span class="badge" :data-overlay="overlay || undefined">
    <slot />
    <Transition name="badge-fade" mode="out-in">
      <span
        v-if="props.kind === 'dot'"
        key="dot"
        class="badge-mark"
        data-kind="dot"
        :data-tone="tone"
        aria-hidden="true"
        ><span class="badge-dot"
      /></span>
      <span
        v-else
        :key="text"
        class="badge-mark"
        data-kind="count"
        :data-tone="tone"
        :aria-hidden="props.label ? 'true' : undefined"
        >{{ text }}</span
      >
    </Transition>
    <span v-if="props.label" class="badge-label">{{ props.label }}</span>
  </span>
</template>

<style scoped lang="scss" src="./Badge.scss"></style>
