<script setup lang="ts">
// A data view's record (10.02.1), drawn for the view's layout. List: 60
// tall, a 44 thumbnail, the title (14 / 600) over its mono code and status,
// the meta on the right (a value over a person) and a chevron. Grid: a card
// with 64 of media (44 on phones), the title, code and status. One link (to,
// href) or one button (select) per item, its title stretched over the item;
// hover fills the row or darkens the card's border (80); touch ripples.
// Optional: the view's item slot may draw anything else instead.
import { computed, inject } from "vue";
import { RouterLink } from "vue-router";

import { vRipple } from "@shared/directives";

import { Icon } from "../../primitives/Icon";

import { dataViewKey, type DataViewItemProps } from "./DataView.types";

const props = withDefaults(defineProps<DataViewItemProps>(), {
  code: undefined,
  icon: "view_in_ar",
  image: undefined,
  imageAlt: "",
  to: undefined,
  href: undefined,
});

const emit = defineEmits<{ select: [] }>();

defineSlots<{
  /** Under the code: a StatusIndicator. */
  status?: () => unknown;
  /** List only, right-aligned: a value over a person ("1.24 kg", "M. Rossi"). */
  meta?: () => unknown;
  /** Replaces the thumbnail. */
  media?: () => unknown;
}>();

const view = inject(dataViewKey, undefined);
const layout = computed(() => view?.layout.value ?? "list");
const tag = computed(() => (props.to ? RouterLink : props.href ? "a" : "button"));
const linkProps = computed(() =>
  props.to ? { to: props.to } : props.href ? { href: props.href } : { type: "button" },
);
</script>

<template>
  <div v-ripple class="data-view-item" :data-layout="layout">
    <div class="data-view-item-media">
      <slot name="media">
        <img v-if="props.image" :src="props.image" :alt="props.imageAlt" />
        <Icon v-else :name="props.icon" size="m" />
      </slot>
    </div>
    <div class="data-view-item-body">
      <component
        :is="tag"
        v-bind="linkProps"
        class="data-view-item-link"
        @click="!props.to && !props.href && emit('select')"
      >
        {{ props.title }}
      </component>
      <span v-if="props.code" class="data-view-item-code">{{ props.code }}</span>
      <span v-if="$slots.status" class="data-view-item-status"><slot name="status" /></span>
    </div>
    <div v-if="layout === 'list' && $slots.meta" class="data-view-item-meta">
      <slot name="meta" />
    </div>
    <Icon v-if="layout === 'list'" class="data-view-item-chevron" name="chevron_right" size="m" />
  </div>
</template>

<style scoped lang="scss" src="./DataViewItem.scss"></style>
