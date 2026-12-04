<script setup lang="ts">
// Status indicator (03.16): where a record is in its life, configured by
// rules that map the value to a label, a colour and a template. The word
// carries the meaning: every template shows the label, and the marks (bar,
// dot, icon) are hidden from screen readers. Changes cross-fade in 160 ms and,
// where the user made them, are announced politely.
import { computed, watch, type Component } from "vue";

import { announce as speak } from "@shared/composables";
import { Icon, Tag, type TagFill } from "@shared/components/primitives";

import { matchStatus } from "./status-rules";
import type { StatusIndicatorProps, StatusTone } from "./StatusIndicator.types";

const props = withDefaults(defineProps<StatusIndicatorProps>(), {
  record: undefined,
  template: "bar",
  announce: false,
});

const toneColors: Record<StatusTone, string> = {
  neutral: "var(--color-ink-muted)",
  info: "var(--color-info)",
  success: "var(--color-success)",
  warning: "var(--color-warning)",
  danger: "var(--color-danger)",
};

const tagFills: Record<StatusTone, TagFill> = {
  neutral: "neutral",
  info: "accent",
  success: "success",
  warning: "warning",
  danger: "danger",
};

const rule = computed(() => matchStatus(props.rules, props.value, props.record));
const label = computed(() => rule.value?.label ?? String(props.value ?? ""));
const tone = computed(() => (rule.value?.color ? undefined : (rule.value?.tone ?? "neutral")));
const color = computed(() => rule.value?.color ?? toneColors[tone.value ?? "neutral"]);
const template = computed(() => rule.value?.template ?? props.template);
const builtIn = computed(() => (typeof template.value === "string" ? template.value : undefined));
const custom = computed(() =>
  typeof template.value === "string" ? undefined : (template.value as Component),
);

// A custom colour tints the tag: the colour on 16 % of itself.
const tagStyle = computed(() =>
  tone.value
    ? undefined
    : {
        "--tag-fill": `color-mix(in srgb, ${color.value} 16%, transparent)`,
        "--tag-ink": color.value,
      },
);

watch(label, (now, before) => {
  if (props.announce && now && now !== before) speak(now);
});
</script>

<template>
  <span class="status" :style="{ '--status-color': color }">
    <Transition name="status-fade" mode="out-in">
      <component
        :is="custom"
        v-if="custom"
        :key="`custom-${label}`"
        :label="label"
        :color="color"
        :tone="tone"
      />
      <Tag
        v-else-if="builtIn === 'tag'"
        :key="`tag-${label}`"
        :label="label"
        :fill="tone ? tagFills[tone] : 'neutral'"
        :style="tagStyle"
      />
      <span v-else :key="`${builtIn}-${label}`" class="status-item" :data-template="builtIn">
        <Icon
          v-if="builtIn === 'icon' && rule?.icon"
          class="status-icon"
          :name="rule.icon"
          size="s"
          filled
        />
        <span v-else-if="builtIn !== 'icon'" class="status-mark" aria-hidden="true" />
        <span class="status-label">{{ label }}</span>
      </span>
    </Transition>
  </span>
</template>

<style scoped lang="scss" src="./StatusIndicator.scss"></style>
