<script setup lang="ts">
// Section (02.08): a titled part of a page: a header with an optional
// description and actions, then its content. Titles are headings in order
// (h2 sections, h3 subsections under the page's h1), never chosen for size.
// Actions in the header act on this section only; a section with actions is
// a region named by its title. Put sections in a Stack (gap 6 between
// sections, 5 between subsections) for the page's rhythm.
import { computed, useId, useSlots } from "vue";

import type { SectionProps } from "./Section.types";

const props = withDefaults(defineProps<SectionProps>(), {
  level: 2,
  description: undefined,
  divider: false,
});

const slots = useSlots();
const id = useId();
const hasActions = computed(() => Boolean(slots.actions));
</script>

<template>
  <section
    class="section"
    :data-level="props.level"
    :data-divider="props.divider || undefined"
    :aria-labelledby="hasActions ? `${id}-title` : undefined"
  >
    <header class="section-header">
      <div class="section-heading">
        <component :is="`h${props.level}`" :id="`${id}-title`" class="section-title">{{
          props.title
        }}</component>
        <p v-if="props.description" class="section-description">{{ props.description }}</p>
      </div>
      <div v-if="hasActions" class="section-actions">
        <slot name="actions" />
      </div>
    </header>
    <div class="section-body">
      <slot />
    </div>
  </section>
</template>

<style scoped lang="scss" src="./Section.scss"></style>
