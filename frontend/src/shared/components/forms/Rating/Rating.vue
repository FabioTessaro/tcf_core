<script setup lang="ts">
// Rating (05.26): a score from one to five as stars (supplier ratings,
// quality reviews, feedback). Stars use the accent: they are a control, not
// decoration. Input is whole stars; halves only in read-only averages, read
// as "3.5 out of 5, 24 reviews". A word beside the stars names the score.
// Hover previews (80), a click commits; on phones a tap commits, stars 32
// with 44 targets. Clicking the current score again, or the clear icon,
// clears. A radio group of five radios "1 star" … "5 stars" (native: one
// tab stop, arrows choose). Filling runs left to right, 30 ms apart.
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";

import { useFieldControl, useFieldId, usePhone } from "@shared/composables";

import { Icon } from "../../primitives/Icon";

import type { RatingProps } from "./Rating.types";

const props = withDefaults(defineProps<RatingProps>(), {
  modelValue: null,
  words: false,
  clearable: false,
  count: undefined,
  id: undefined,
  ariaLabel: undefined,
  invalid: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  size: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: number | null];
  change: [value: number | null];
}>();

const { t } = useI18n();
const control = useFieldControl(props, "rating");
const name = useFieldId("rating-name");
const preview = ref<number>();
const phone = usePhone();
/** Stars 24 (small 16; 32 on phones). */
const starSize = computed(() => {
  if (phone.value) return "2xl";
  return control.size.value === "s" ? "s" : "xl";
});

const stars = [1, 2, 3, 4, 5];
const shown = computed(() => preview.value ?? props.modelValue ?? 0);

function fill(star: number): "full" | "half" | "none" {
  if (shown.value >= star) return "full";
  if (shown.value >= star - 0.5) return "half";
  return "none";
}

function set(value: number | null): void {
  if (control.disabled.value || control.readonly.value) return;
  emit("update:modelValue", value);
  emit("change", value);
}

/** A click on the chosen star clears; native radios do not fire change for it. */
function onClick(star: number): void {
  if (star === props.modelValue) set(null);
}

const word = computed(() => {
  const score = Math.round(shown.value);
  return score >= 1 && score <= 5 ? t(`common.form.rating.words.${score}`) : "";
});

const summary = computed(() =>
  t(
    "common.form.rating.average",
    { value: props.modelValue ?? 0, count: props.count ?? 0 },
    props.count === undefined ? 0 : props.count === 1 ? 1 : 2,
  ),
);
</script>

<template>
  <div
    v-if="control.readonly.value"
    class="rating"
    data-readonly
    :data-size="control.size.value"
    role="img"
    :aria-label="summary"
  >
    <span class="rating-stars">
      <span v-for="star in stars" :key="star" class="rating-star" :data-fill="fill(star)">
        <Icon
          :name="fill(star) === 'half' ? 'star_half' : 'star'"
          :filled="fill(star) !== 'none'"
          :size="starSize"
        />
      </span>
    </span>
    <span v-if="props.count !== undefined" class="rating-count" aria-hidden="true">
      {{ props.modelValue ?? 0 }} · {{ props.count }}
    </span>
  </div>
  <div
    v-else
    :id="control.id.value"
    class="rating"
    role="radiogroup"
    :data-size="control.size.value"
    :data-disabled="control.disabled.value || undefined"
    :data-invalid="control.invalid.value || undefined"
    :aria-labelledby="control.ariaLabel.value ? undefined : control.labelledBy.value"
    :aria-label="control.ariaLabel.value"
    :aria-describedby="control.describedBy.value"
    :aria-required="control.required.value || undefined"
    :aria-invalid="control.invalid.value || undefined"
    @pointerleave="preview = undefined"
  >
    <span class="rating-stars">
      <label
        v-for="star in stars"
        :key="star"
        class="rating-star"
        :data-fill="fill(star)"
        :data-preview="preview !== undefined || undefined"
        :style="{ '--star-index': star - 1 }"
        @pointerenter="
          (event: PointerEvent) =>
            event.pointerType === 'mouse' && !control.disabled.value && (preview = star)
        "
      >
        <input
          class="rating-input"
          type="radio"
          :name="name"
          :value="star"
          :checked="props.modelValue === star"
          :disabled="control.disabled.value"
          :aria-label="t('common.form.rating.star', { count: star }, star)"
          @change="set(star)"
          @click="onClick(star)"
        />
        <Icon name="star" :filled="fill(star) !== 'none'" :size="starSize" />
      </label>
    </span>
    <span v-if="props.words" class="rating-word" aria-hidden="true">{{ word }}</span>
    <button
      v-if="props.clearable && props.modelValue !== null && !control.disabled.value"
      type="button"
      class="rating-clear"
      :aria-label="t('common.form.rating.clear')"
      @click="set(null)"
    >
      <Icon name="close" size="m" />
    </button>
  </div>
</template>

<style scoped lang="scss" src="./Rating.scss"></style>
