<script setup lang="ts">
// Tag (03.17): a read-only label that classifies (a material, a process, a
// revision, a certificate). Never hover, never focus: something the user can
// remove or toggle is a chip, and where a record is in its life is a status.
// An optional leading icon supports the word, never replaces it.
import { computed } from "vue";

import { Icon } from "../Icon";

import { tagIcon } from "./tag-icon";
import type { TagProps } from "./Tag.types";

const props = withDefaults(defineProps<TagProps>(), {
  label: "",
  fill: "neutral",
  cut: false,
  icon: undefined,
  iconRules: undefined,
});

const icon = computed(() =>
  tagIcon({
    label: props.label,
    fill: props.fill,
    cut: props.cut,
    icon: props.icon,
    rules: props.iconRules,
  }),
);
</script>

<template>
  <span
    class="tag"
    :data-fill="props.cut ? 'contrast' : props.fill"
    :data-cut="props.cut || undefined"
  >
    <Icon v-if="icon" :name="icon" size="xs" filled />
    <span class="tag-label"
      ><slot>{{ props.label }}</slot></span
    >
  </span>
</template>

<style scoped lang="scss" src="./Tag.scss"></style>
