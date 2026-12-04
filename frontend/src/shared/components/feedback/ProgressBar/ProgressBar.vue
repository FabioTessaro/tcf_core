<script setup lang="ts">
// Progress bar (03.12): how far a measurable task has got, for work over
// 2 s (below that, a spinner). A label and a number, and the time left when
// known. The fill ends in the brand slash and eases to each value; values
// never move backwards (a new task starts again from 0). Without a value a
// slanted segment slides (indeterminate). Completion is announced politely.
import { computed, ref, useId, watch } from "vue";
import { useI18n } from "vue-i18n";

import { announce } from "@shared/composables";

import type { ProgressBarProps } from "./ProgressBar.types";

const props = withDefaults(defineProps<ProgressBarProps>(), {
  value: undefined,
  max: 100,
  tone: "accent",
  showValue: true,
  timeLeft: undefined,
});

const { t, n } = useI18n();
const id = useId();

const shown = ref(props.value ?? 0);
watch(
  () => props.value,
  (value) => {
    if (value === undefined) return;
    const clamped = Math.min(Math.max(value, 0), props.max);
    shown.value = clamped === 0 ? 0 : Math.max(shown.value, clamped);
    if (clamped >= props.max) announce(t("common.progress.done", { label: props.label }));
  },
);

const indeterminate = computed(() => props.value === undefined);
const fraction = computed(() => (props.max > 0 ? shown.value / props.max : 0));
const percent = computed(() => n(fraction.value, { style: "percent" }));
</script>

<template>
  <div class="progress" :data-tone="props.tone">
    <div class="progress-header">
      <span :id="`${id}-label`" class="progress-label">{{ props.label }}</span>
      <span v-if="props.timeLeft" class="progress-time">{{ props.timeLeft }}</span>
      <span v-if="props.showValue && !indeterminate" class="progress-value">{{ percent }}</span>
    </div>
    <div
      class="progress-track"
      role="progressbar"
      :aria-labelledby="`${id}-label`"
      aria-valuemin="0"
      :aria-valuemax="props.max"
      :aria-valuenow="indeterminate ? undefined : shown"
      :aria-valuetext="indeterminate ? undefined : percent"
      :data-indeterminate="indeterminate || undefined"
    >
      <span v-if="indeterminate" class="progress-segment" />
      <span v-else class="progress-fill" :style="{ '--progress': fraction }" />
    </div>
  </div>
</template>

<style scoped lang="scss" src="./ProgressBar.scss"></style>
