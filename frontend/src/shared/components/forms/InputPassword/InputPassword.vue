<script setup lang="ts">
// Input password (05.09): masked, with a show / hide toggle (an eye button,
// aria-pressed, 36 hit, 44 on phones). Revealed until toggled back or the
// form is submitted; on phones it is revealed by default after the first
// wrong attempt. Paste is never blocked. Caps Lock on is said under the field
// while it has focus (desktop). Creating a password: the rules show before
// typing and tick live (120); the 4-segment meter (160) reads its level as
// text, never colour alone. A confirmation field shows a check and "Passwords
// match." when it matches, an error on blur when it does not.
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { announce, useFieldControl, usePhone } from "@shared/composables";

import { Icon } from "../../primitives/Icon";
import { FieldBox } from "../FieldBox";

import type { InputPasswordProps } from "./InputPassword.types";
import { passwordStrength } from "./strength";

const props = withDefaults(defineProps<InputPasswordProps>(), {
  modelValue: "",
  autocomplete: undefined,
  rules: undefined,
  meter: false,
  matches: undefined,
  placeholder: undefined,
  name: undefined,
  id: undefined,
  ariaLabel: undefined,
  invalid: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  size: undefined,
  variant: undefined,
  fluid: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: string];
  change: [value: string];
}>();

const { t } = useI18n();
const control = useFieldControl(props, "password");
const phone = usePhone();
const input = ref<HTMLInputElement>();
const root = ref<HTMLElement>();

const creating = computed(() => Boolean(props.rules?.length) || props.meter);
const autocomplete = computed(
  () => props.autocomplete ?? (creating.value ? "new-password" : "current-password"),
);

// --- Reveal ---------------------------------------------------------------------------

const revealed = ref(false);
let failedOnce = false;

watch(
  () => control.invalid.value,
  (invalid) => {
    if (invalid && phone.value && !failedOnce) {
      failedOnce = true;
      revealed.value = true;
    }
  },
);

function hideOnSubmit(): void {
  revealed.value = false;
}

let form: HTMLFormElement | null = null;
onMounted(() => {
  form = root.value?.closest("form") ?? null;
  form?.addEventListener("submit", hideOnSubmit);
});
onBeforeUnmount(() => form?.removeEventListener("submit", hideOnSubmit));

// --- Caps Lock ------------------------------------------------------------------------

const capsLock = ref(false);
const focused = ref(false);

function readCaps(event: KeyboardEvent | MouseEvent): void {
  capsLock.value = event.getModifierState?.("CapsLock") ?? false;
}

// --- Rules, meter, match ---------------------------------------------------------------

const ruleStates = computed(
  () => props.rules?.map((rule) => ({ label: rule.label, met: rule.test(props.modelValue) })) ?? [],
);
const strength = computed(() => passwordStrength(props.modelValue));
const matched = computed(
  () =>
    props.matches !== undefined && props.modelValue !== "" && props.modelValue === props.matches,
);

watch(matched, (now) => {
  if (now) announce(t("common.form.password.match"));
});
watch(
  () => props.modelValue,
  () => {
    if (props.matches !== undefined && matched.value) control.setError(undefined);
  },
);
onBeforeUnmount(() => control.setError(undefined));

let committed = props.modelValue;

function onInput(event: Event): void {
  emit("update:modelValue", (event.target as HTMLInputElement).value);
}

function onBlur(): void {
  focused.value = false;
  if (props.matches !== undefined) {
    const wrong = props.modelValue !== "" && props.modelValue !== props.matches;
    control.setError(wrong ? t("common.form.password.mismatch") : undefined);
  }
  if (props.modelValue === committed) return;
  committed = props.modelValue;
  emit("change", props.modelValue);
}

const capsId = `${control.id.value}-caps`;
const rulesId = `${control.id.value}-rules`;
const meterId = `${control.id.value}-meter`;
const describedBy = computed(
  () =>
    [
      control.describedBy.value,
      capsLock.value && focused.value ? capsId : undefined,
      ruleStates.value.length ? rulesId : undefined,
      props.meter && props.modelValue ? meterId : undefined,
    ]
      .filter(Boolean)
      .join(" ") || undefined,
);

defineExpose({ focus: () => input.value?.focus() });
</script>

<template>
  <div
    ref="root"
    class="input-password"
    :data-fluid="control.fluid.value || undefined"
    :data-meter="props.meter || undefined"
  >
    <FieldBox
      :id="control.id.value"
      :size="control.size.value"
      :variant="control.variant.value"
      :invalid="control.invalid.value"
      :disabled="control.disabled.value"
      :readonly="control.readonly.value"
      :filled="props.modelValue !== ''"
      :label="control.label.value"
      :label-id="control.field?.labelId"
      :label-position="control.labelPosition.value"
      :float-placement="control.floatPlacement.value"
      :required="control.required.value"
      :status="matched ? 'success' : undefined"
      :fluid="control.fluid.value"
    >
      <input
        :id="control.id.value"
        ref="input"
        class="field-box-input input-password-input"
        :type="revealed ? 'text' : 'password'"
        :value="props.modelValue"
        :name="props.name"
        :placeholder="props.placeholder"
        :autocomplete="autocomplete"
        spellcheck="false"
        autocapitalize="off"
        :data-masked="!revealed || undefined"
        :disabled="control.disabled.value"
        :readonly="control.readonly.value"
        :required="control.required.value"
        :aria-required="control.required.value || undefined"
        :aria-invalid="control.invalid.value || undefined"
        :aria-describedby="describedBy"
        :aria-label="control.ariaLabel.value"
        @input="onInput"
        @focus="focused = true"
        @blur="onBlur"
        @keydown="readCaps"
        @keyup="readCaps"
        @mousedown="readCaps"
      />
      <template #trailing>
        <button
          type="button"
          class="input-password-toggle"
          :aria-pressed="revealed"
          :aria-label="t('common.form.password.show')"
          :disabled="control.disabled.value"
          @click="revealed = !revealed"
        >
          <Icon :name="revealed ? 'visibility_off' : 'visibility'" size="l" />
        </button>
      </template>
    </FieldBox>
    <p v-if="capsLock && focused" :id="capsId" class="input-password-caps" role="status">
      <Icon name="keyboard_capslock" size="s" />{{ t("common.form.password.capsLock") }}
    </p>
    <div v-if="props.meter" class="input-password-meter" aria-hidden="true">
      <span
        v-for="segment in 4"
        :key="segment"
        class="input-password-segment"
        :data-on="segment <= strength.segments || undefined"
        :data-level="strength.level"
      />
    </div>
    <p
      v-if="props.meter && props.modelValue"
      :id="meterId"
      class="input-password-level"
      :data-level="strength.level"
    >
      <span class="input-password-hidden">{{
        t("common.form.password.strength", {
          level: t(`common.form.password.levels.${strength.level}`),
        })
      }}</span><span aria-hidden="true">{{
        t(`common.form.password.levels.${strength.level}`)
      }}</span>
    </p>
    <ul v-if="ruleStates.length" :id="rulesId" class="input-password-rules">
      <li
        v-for="rule in ruleStates"
        :key="rule.label"
        class="input-password-rule"
        :data-met="rule.met || undefined"
      >
        <Icon v-if="rule.met" name="check_circle" size="s" filled />
        <span v-else class="input-password-ring" />
        <span>{{ rule.label }}</span>
        <span class="input-password-hidden">{{
          rule.met ? t("common.form.password.met") : t("common.form.password.unmet")
        }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped lang="scss" src="./InputPassword.scss"></style>
