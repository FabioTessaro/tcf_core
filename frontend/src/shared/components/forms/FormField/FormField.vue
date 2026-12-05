<script setup lang="ts">
// Form field (05.01): the frame around one control. The label names it and
// is always there: on top (default), at the side in compact forms (top on
// phones), visually hidden, or inside the control's box (float and ifta
// labels, drawn by FieldBox). A click on it focuses the control. Under the
// control: the helper text, replaced (not joined) by the error, and the
// character counter of text areas.
//
// The control inside takes its id, state and descriptions from this frame
// (useFieldControl); errors come from the error prop, then the Form's errors
// for the field's name (FE-CLI-003), then the control's own ("November has
// 30 days."). Required: a danger * (aria-hidden) and aria-required on the
// control. Groups of checkboxes or radios use a fieldset with a legend. Errors
// and notices are announced politely as they appear.
import { computed, onBeforeUnmount, ref, toRef, useSlots, watch } from "vue";
import { useI18n } from "vue-i18n";

import {
  injectForm,
  provideField,
  useFieldId,
  usePhone,
  type FieldCounter,
} from "@shared/composables";
import { vTooltip } from "@shared/directives";

import { Popover } from "../../overlays/Popover";
import { Icon } from "../../primitives/Icon";

import type { FormFieldProps } from "./FormField.types";

const props = withDefaults(defineProps<FormFieldProps>(), {
  labelPosition: "top",
  floatPlacement: "border",
  helper: undefined,
  error: undefined,
  required: false,
  optional: false,
  disabled: false,
  readonly: false,
  info: undefined,
  name: undefined,
  size: undefined,
  variant: undefined,
  group: false,
  id: undefined,
});

defineSlots<{
  default?: (scope: { id: string; describedBy: string | undefined; invalid: boolean }) => unknown;
  /** An action in the label row, right-aligned ("Generate", "Forgot password?"). */
  action?: () => unknown;
}>();

const { t } = useI18n();
const slots = useSlots();
const phone = usePhone();
const form = injectForm();

const generated = useFieldId("field");
const id = computed(() => props.id ?? generated);
const labelId = `${generated}-label`;
const helperId = `${generated}-helper`;
const errorId = `${generated}-error`;
const counterId = `${generated}-counter`;

// Phones: side labels stack on top; float labels sit inside a taller box.
const position = computed(() =>
  phone.value && props.labelPosition === "side" ? "top" : props.labelPosition,
);
const placement = computed(() =>
  phone.value && props.floatPlacement === "border" ? "inside" : props.floatPlacement,
);
const inBox = computed(() => position.value === "float" || position.value === "ifta");

// --- Errors, notices, counter ------------------------------------------------------

const localError = ref<string>();
const notice = ref<string>();
const counter = ref<FieldCounter>();
let noticeTimer: ReturnType<typeof setTimeout> | undefined;

const formError = computed(() => (props.name ? form?.errors.value[props.name] : undefined));
const error = computed(() => props.error ?? formError.value ?? localError.value);
const helper = computed(() => notice.value ?? props.helper);

const describedBy = computed(() => {
  const ids = [];
  if (error.value) ids.push(errorId);
  else if (helper.value) ids.push(helperId);
  if (counter.value) ids.push(counterId);
  return ids.length ? ids.join(" ") : undefined;
});

function notify(message: string, ms: number): void {
  clearTimeout(noticeTimer);
  notice.value = message;
  noticeTimer = setTimeout(() => (notice.value = undefined), ms);
}

onBeforeUnmount(() => clearTimeout(noticeTimer));

provideField({
  id: id.value,
  labelId,
  group: props.group,
  label: toRef(props, "label"),
  labelPosition: position,
  floatPlacement: placement,
  required: toRef(props, "required"),
  disabled: toRef(props, "disabled"),
  readonly: toRef(props, "readonly"),
  invalid: computed(() => Boolean(error.value)),
  size: toRef(props, "size"),
  variant: toRef(props, "variant"),
  describedBy,
  setError: (message) => (localError.value = message),
  setCounter: (value) => (counter.value = value),
  notify,
});

// --- Form registration -------------------------------------------------------------

watch(
  () => props.name,
  (name, previous) => {
    if (previous) form?.unregister(previous);
    if (name) form?.register(name, { id: id.value, label: props.label });
  },
  { immediate: true },
);
onBeforeUnmount(() => props.name && form?.unregister(props.name));

const infoOpen = ref(false);
const showHead = computed(() => !inBox.value || props.group);
const hasAction = computed(() => Boolean(slots.action));
</script>

<template>
  <component
    :is="props.group ? 'fieldset' : 'div'"
    class="form-field"
    :data-label-position="position"
    :data-disabled="props.disabled || undefined"
    :data-invalid="Boolean(error) || undefined"
    :aria-describedby="props.group ? describedBy : undefined"
    :aria-invalid="props.group && error ? 'true' : undefined"
  >
    <component
      :is="props.group ? 'legend' : 'div'"
      v-if="showHead"
      class="form-field-head"
      :data-hidden="position === 'hidden' || undefined"
    >
      <component
        :is="props.group ? 'span' : 'label'"
        :id="labelId"
        class="form-field-label"
        :for="props.group ? undefined : id"
        >{{ props.label
        }}<span v-if="props.required" class="form-field-required" aria-hidden="true"> *</span
        ><span v-if="props.optional" class="form-field-optional">
          {{ t("common.form.optional") }}</span
        ></component
      >
      <template v-if="props.info && position !== 'hidden'">
        <Popover v-if="phone" v-model:open="infoOpen" :title="props.label">
          <template #trigger="{ props: trigger }">
            <button
              type="button"
              class="form-field-info"
              :aria-label="t('common.form.info', { label: props.label })"
              v-bind="trigger"
            >
              <Icon name="info" size="s" />
            </button>
          </template>
          <p class="form-field-info-text">{{ props.info }}</p>
        </Popover>
        <button
          v-else
          v-tooltip="props.info"
          type="button"
          class="form-field-info"
          :aria-label="t('common.form.info', { label: props.label })"
        >
          <Icon name="info" size="s" />
        </button>
      </template>
      <span v-if="hasAction" class="form-field-action"><slot name="action" /></span>
      <span
        v-if="counter?.placement === 'label'"
        :id="counterId"
        class="form-field-counter"
        :data-full="counter.full || undefined"
        >{{ counter.text }}</span
      >
    </component>
    <div class="form-field-control">
      <slot :id="id" :described-by="describedBy" :invalid="Boolean(error)" />
    </div>
    <div
      v-if="error || helper || counter?.placement === 'below'"
      class="form-field-foot"
      :data-position="position"
      aria-live="polite"
    >
      <Transition name="form-field-message" mode="out-in">
        <p v-if="error" :id="errorId" :key="`e-${error}`" class="form-field-error">
          <Icon name="error" size="s" filled />
          <span>{{ error }}</span>
        </p>
        <p v-else-if="helper" :id="helperId" :key="`h-${helper}`" class="form-field-helper">
          {{ helper }}
        </p>
      </Transition>
      <span
        v-if="counter?.placement === 'below'"
        :id="counterId"
        class="form-field-counter"
        :data-full="counter.full || undefined"
        >{{ counter.text }}</span
      >
    </div>
  </component>
</template>

<style scoped lang="scss" src="./FormField.scss"></style>
