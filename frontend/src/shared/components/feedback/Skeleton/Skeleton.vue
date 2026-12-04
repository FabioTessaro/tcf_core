<script setup lang="ts">
// Skeleton (03.14): a region whose first load shows placeholders in the shape
// of its content (the placeholder slot, built from SkeletonShape), so the
// page does not jump when it arrives. Nothing shows for the first 300 ms;
// after 10 s a message replaces the placeholder. The region is aria-busy
// while loading; the content fades in. Only slow loads announce completion.
// For a refresh of content already shown, use BlockUI instead.
import { onBeforeUnmount, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { announce } from "@shared/composables";

import type { SkeletonProps } from "./Skeleton.types";

const props = withDefaults(defineProps<SkeletonProps>(), {
  slowAfter: 10_000,
  doneMessage: undefined,
});

const { t } = useI18n();
const slow = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

watch(
  () => props.loading,
  (loading) => {
    clearTimeout(timer);
    if (loading) {
      slow.value = false;
      timer = setTimeout(() => (slow.value = true), props.slowAfter);
    } else if (slow.value) {
      slow.value = false;
      if (props.doneMessage) announce(props.doneMessage);
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div class="skeleton" :aria-busy="props.loading ? 'true' : undefined">
    <Transition name="skeleton-content" mode="out-in">
      <p v-if="props.loading && slow" key="slow" class="skeleton-slow" role="status">
        <slot name="slow">{{ t("common.skeleton.slow") }}</slot>
      </p>
      <div v-else-if="props.loading" key="placeholder" class="skeleton-placeholder">
        <slot name="placeholder" />
      </div>
      <div v-else key="content" class="skeleton-content">
        <slot />
      </div>
    </Transition>
  </div>
</template>

<style scoped lang="scss" src="./Skeleton.scss"></style>
