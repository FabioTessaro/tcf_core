<script setup lang="ts">
// Avatar (03.02): a person, team or supplier as a square tile with initials,
// a photo or an icon, never round. Initials are the first letters of the
// first and last names, one letter below 24 px; a photo fades in over them.
// Presence is a slanted square on the corner and a word for screen readers.
import { computed, ref, watch } from "vue";

import { Icon, type IconSize } from "../Icon";

import { useTexts } from "@shared/composables";
import type { AvatarProps, AvatarSize } from "./Avatar.types";

const props = withDefaults(defineProps<AvatarProps>(), {
  src: undefined,
  icon: undefined,
  size: "m",
  presence: undefined,
  color: undefined,
  decorative: false,
});

const { t } = useTexts(() => props.texts);

const iconSizes: Record<AvatarSize, IconSize> = {
  xs: "xs",
  s: "xs",
  m: "l",
  l: "xl",
  xl: "2xl",
};

const initials = computed(() => {
  const words = props.name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? "") : "";
  return (props.size === "xs" ? first : first + last).toLocaleUpperCase();
});

const loaded = ref(false);
const failed = ref(false);
watch(
  () => props.src,
  () => {
    loaded.value = false;
    failed.value = false;
  },
);
</script>

<template>
  <span class="avatar" :data-size="props.size">
    <span
      class="avatar-tile"
      :style="props.color ? { '--avatar-fill': props.color } : undefined"
      :data-custom="props.color ? '' : undefined"
      :role="props.decorative ? undefined : 'img'"
      :aria-label="props.decorative ? undefined : props.name"
      :aria-hidden="props.decorative ? 'true' : undefined"
    >
      <Icon v-if="props.icon" :name="props.icon" :size="iconSizes[props.size]" />
      <!-- Drawn by CSS, never text: a button or link holding a decorative avatar
           keeps its visible text inside its name (WCAG 2.5.3). -->
      <span v-else class="avatar-initials" :data-initials="initials" aria-hidden="true" />
      <img
        v-if="props.src && !failed"
        class="avatar-photo"
        :src="props.src"
        alt=""
        :data-loaded="loaded || undefined"
        @load="loaded = true"
        @error="failed = true"
      />
    </span>
    <span
      v-if="props.presence"
      class="avatar-presence"
      :data-presence="props.presence"
      aria-hidden="true"
    />
    <span v-if="props.presence" class="avatar-presence-label">{{
      t(`common.avatar.presence.${props.presence}`)
    }}</span>
  </span>
</template>

<style scoped lang="scss" src="./Avatar.scss"></style>
