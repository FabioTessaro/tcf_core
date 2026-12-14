<script setup lang="ts">
// Aspect ratio (02.01): a frame that keeps a width-to-height ratio whatever
// its width, so media never stretches and the page never jumps: the ratio is
// set before the image arrives, a skeleton takes the frame meanwhile, and
// the image fades in over it. Media is cropped (cover) or letterboxed in the
// panel colour (contain), never distorted; never crop a drawing.
import { ref, watch } from "vue";

import { SkeletonShape } from "@shared/components/feedback";

import type { AspectRatioProps } from "./AspectRatio.types";

const props = withDefaults(defineProps<AspectRatioProps>(), {
  ratio: "16:9",
  fit: "cover",
  src: undefined,
  alt: undefined,
  focus: "50% 50%",
});

const loaded = ref(false);
watch(
  () => props.src,
  () => (loaded.value = false),
);
</script>

<template>
  <div
    class="aspect-ratio"
    :style="{ aspectRatio: props.ratio.replace(':', ' / '), '--focus': props.focus }"
    :data-fit="props.fit"
  >
    <template v-if="props.src">
      <SkeletonShape v-if="!loaded" class="aspect-ratio-skeleton" shape="block" />
      <img
        class="aspect-ratio-media"
        :src="props.src"
        :alt="props.alt ?? ''"
        :data-loaded="loaded || undefined"
        @load="loaded = true"
        @error="loaded = true"
      />
    </template>
    <slot v-else />
  </div>
</template>

<style scoped lang="scss" src="./AspectRatio.scss"></style>
