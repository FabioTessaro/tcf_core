<script setup lang="ts">
// Form (FE-CLI-003, 05.01): wires the server's answer to the fields. The
// feature maps the error's fields to translated messages and passes them
// here; each FormField with that name shows its own, and a summary on top
// lists them as links that move focus to the field ("Check 2 fields:"),
// focused when it appears. An error that belongs to no field shows on top
// too. Native validation is off: the fields and the server say what is
// wrong. Submitting emits submit; the browser does not navigate.
import { computed, reactive, ref, toRef, watch } from "vue";
import { useI18n } from "vue-i18n";

import { provideFluid, provideForm, type FormFieldEntry } from "@shared/composables";

import { Message, type MessageField } from "../../feedback/Message";

import type { FormProps } from "./Form.types";

const props = withDefaults(defineProps<FormProps>(), {
  errors: () => ({}),
  message: undefined,
  summary: true,
  fluid: undefined,
});

const emit = defineEmits<{ submit: [event: SubmitEvent] }>();

defineSlots<{ default?: () => unknown }>();

const { t } = useI18n();
const fields = reactive(new Map<string, FormFieldEntry>());

provideForm({
  errors: toRef(props, "errors"),
  register: (name, entry) => fields.set(name, entry),
  unregister: (name) => fields.delete(name),
});
if (props.fluid !== undefined) provideFluid(computed(() => Boolean(props.fluid)));

const listed = computed<MessageField[]>(() =>
  Object.keys(props.errors)
    .map((name) => fields.get(name))
    .filter((entry): entry is FormFieldEntry => Boolean(entry))
    .map((entry) => ({ id: entry.id, label: entry.label })),
);

// A new set of errors is a new summary, focused again.
const round = ref(0);
watch(
  () => [props.errors, props.message],
  () => (round.value += 1),
);

function onSubmit(event: SubmitEvent): void {
  event.preventDefault();
  emit("submit", event);
}
</script>

<template>
  <form class="form" novalidate @submit="onSubmit">
    <Message
      v-if="props.message || (props.summary && listed.length)"
      :key="round"
      class="form-summary"
      severity="danger"
      :title="
        listed.length
          ? t('common.form.summary', { count: listed.length }, listed.length)
          : undefined
      "
      :text="props.message"
      :fields="props.summary ? listed : undefined"
      focus
    />
    <slot />
  </form>
</template>

<style scoped lang="scss">
.form {
  display: flex;
  flex-direction: column;
  gap: var(--density-form-gap);
}
</style>
