<script setup lang="ts">
// Field set (06.04): groups related fields under one name, so the group
// reads as a unit on screen and to assistive technology: an address, a
// contact, a set of approvers. A <fieldset> with its <legend> (13 / 600,
// 15 on phones) and an optional description; disabled on the fieldset
// disables every field. Standard (boxed, 12 × 14 padding), subtle (no
// frame) or filled (--bg and a border; no shadow). Collapsible: the legend
// row is a button with aria-expanded; collapsed it shows the field count
// and it opens when an error arrives. Switch-enabled: a switch in the
// legend; off disables the fields and keeps their values. A group error
// sits under the fields. One level: no field set inside a field set.
import { computed, getCurrentInstance, onMounted, ref, watch } from "vue";

import { Icon } from "../../primitives/Icon";
import ToggleSwitch from "../ToggleSwitch/ToggleSwitch.vue";

import { useTexts } from "@shared/composables";
import type { FieldSetProps } from "./FieldSet.types";

const props = withDefaults(defineProps<FieldSetProps>(), {
  description: undefined,
  variant: "boxed",
  collapsible: false,
  collapsed: undefined,
  switchable: false,
  enabled: undefined,
  error: undefined,
  disabled: false,
});

const emit = defineEmits<{
  "update:collapsed": [collapsed: boolean];
  "update:enabled": [enabled: boolean];
}>();

defineSlots<{ default?: () => unknown }>();

const { t } = useTexts(() => props.texts);
const uid = `fieldset-${getCurrentInstance()?.uid ?? 0}`;
const body = ref<HTMLElement>();

const localCollapsed = ref(props.collapsed ?? false);
watch(
  () => props.collapsed,
  (value) => {
    if (value !== undefined) localCollapsed.value = value;
  },
);
const collapsed = computed(() => props.collapsible && localCollapsed.value);

const localEnabled = ref(props.enabled ?? true);
watch(
  () => props.enabled,
  (value) => {
    if (value !== undefined) localEnabled.value = value;
  },
);
const on = computed(() => !props.switchable || localEnabled.value);

function toggle(): void {
  localCollapsed.value = !localCollapsed.value;
  emit("update:collapsed", localCollapsed.value);
}

function setEnabled(value: boolean): void {
  localEnabled.value = value;
  emit("update:enabled", value);
}

// Errors open the way: the group's own, or a field marked invalid inside.
watch(
  () => props.error,
  (error) => {
    if (error && localCollapsed.value) {
      localCollapsed.value = false;
      emit("update:collapsed", false);
    }
  },
);

const fieldCount = ref(0);
function count(): void {
  fieldCount.value =
    body.value?.querySelectorAll("input:not([type='hidden']), select, textarea, [role='combobox']")
      .length ?? 0;
}
onMounted(count);

const describedBy = computed(
  () =>
    [props.description ? `${uid}-description` : undefined, props.error ? `${uid}-error` : undefined]
      .filter(Boolean)
      .join(" ") || undefined,
);
</script>

<template>
  <fieldset
    class="field-set"
    :data-variant="props.variant"
    :data-collapsed="collapsed || undefined"
    :data-invalid="props.error ? '' : undefined"
    :disabled="props.disabled || !on || undefined"
    :aria-describedby="describedBy"
    :aria-invalid="props.error ? 'true' : undefined"
  >
    <legend class="field-set-legend">
      <button
        v-if="props.collapsible"
        type="button"
        class="field-set-toggle"
        :aria-expanded="!collapsed"
        :aria-controls="`${uid}-body`"
        @click="toggle"
      >
        <span class="field-set-title">{{ props.legend }}</span>
        <span v-if="collapsed && fieldCount" class="field-set-count">{{
          t("common.fieldSet.fields", { count: fieldCount }, fieldCount)
        }}</span>
        <Icon class="field-set-chevron" name="expand_more" size="l" />
      </button>
      <span v-else class="field-set-title">{{ props.legend }}</span>
      <!-- A disabled set offers no switch: nothing in it can be turned on. -->
      <ToggleSwitch
        v-if="props.switchable && !props.disabled"
        class="field-set-switch"
        :model-value="localEnabled"
        :aria-label="t('common.fieldSet.enable', { label: props.legend })"
        @update:model-value="setEnabled"
      />
    </legend>
    <p v-if="props.description" :id="`${uid}-description`" class="field-set-description">
      {{ props.description }}
    </p>
    <div :id="`${uid}-body`" class="field-set-collapse" :inert="collapsed || undefined">
      <div class="field-set-collapse-inner">
        <div ref="body" class="field-set-body"><slot /></div>
      </div>
    </div>
    <p v-if="props.error" :id="`${uid}-error`" class="field-set-error">
      <Icon name="error" size="s" filled />
      <span>{{ props.error }}</span>
    </p>
  </fieldset>
</template>

<style scoped lang="scss" src="./FieldSet.scss"></style>
