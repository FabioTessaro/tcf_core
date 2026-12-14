<script setup lang="ts">
// Colour picker (05.24): a colour from presets or defined precisely, mostly
// for tagging and charts, so the swatches come first and the free picker is
// opt-in. Stored as HEX. Inline swatches by default; or a field with the
// colour's preview (cut at 10°) and its value, typed or picked in a popover
// under the field (160 in, 120 out); or a compact swatch button. On phones
// the popover is a bottom sheet with larger swatches; area and hue take
// touch drags.
import { computed, nextTick, ref, watch, type ComponentPublicInstance } from "vue";

import { useFieldControl, useTexts } from "@shared/composables";
import { contrastRatio, formatNumber, hexToRgb, normaliseHex } from "@shared/utils";

import { Icon } from "../../primitives/Icon";
import { FieldBox } from "../FieldBox";
import { FieldPanel } from "../FieldPanel";

import ColourPanel from "./ColourPanel.vue";
import type { ColourPickerProps } from "./ColourPicker.types";

const props = withDefaults(defineProps<ColourPickerProps>(), {
  modelValue: null,
  swatches: () => [],
  display: "swatches",
  custom: false,
  contrast: false,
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
  "update:modelValue": [value: string | null];
  change: [value: string | null];
}>();

const { t, locale } = useTexts(() => props.texts);
const control = useFieldControl(props, "colour");

const box = ref<ComponentPublicInstance>();
const compact = ref<HTMLButtonElement>();
const panel = ref<InstanceType<typeof ColourPanel>>();
const anchor = computed(
  () =>
    (props.display === "compact" ? compact.value : (box.value?.$el as HTMLElement | undefined)) ??
    null,
);
const panelId = computed(() => `${control.id.value}-panel`);
const open = ref(false);
const value = computed(() => (props.modelValue ? normaliseHex(props.modelValue) : null));
const locked = computed(() => control.disabled.value || control.readonly.value);
const label = computed(() => control.label.value || t("common.form.colour.open"));

function set(next: string | null): void {
  if (locked.value || next === value.value) return;
  emit("update:modelValue", next);
  emit("change", next);
}

function setOpen(next: boolean): void {
  if (locked.value || next === open.value) return;
  open.value = next;
  if (next) void nextTick(() => panel.value?.focus());
}

function onPick(): void {
  // A swatch is a whole choice; the free picker keeps the popover open.
  if (!props.custom) {
    setOpen(false);
    (props.display === "compact" ? compact.value : button.value)?.focus();
  }
}

function onDismiss(reason: "escape" | "outside"): void {
  setOpen(false);
  if (reason === "escape") (props.display === "compact" ? compact.value : button.value)?.focus();
}

// --- The field's typed value ---------------------------------------------------------

const button = ref<HTMLButtonElement>();
const text = ref("");

watch(value, (hex) => (text.value = hex ?? ""), { immediate: true });

// The input mask: "#" then up to six hex digits, upper case; anything else
// typed or pasted is dropped. The caret stays where it was.
function maskText(event: Event): void {
  const input = event.target as HTMLInputElement;
  const before = input.value;
  const caret = input.selectionStart ?? before.length;
  const digits = before
    .replace(/[^0-9a-f]/gi, "")
    .slice(0, 6)
    .toUpperCase();
  const masked = digits || before.includes("#") ? `#${digits}` : "";
  if (masked === before) return;
  const kept = before.slice(0, caret).replace(/[^0-9a-f]/gi, "").length;
  text.value = masked;
  input.value = masked;
  const position = Math.min(masked.length, kept + (masked ? 1 : 0));
  input.setSelectionRange(position, position);
}

function commitText(): void {
  if (!text.value.trim()) {
    control.setError(undefined);
    set(null);
    return;
  }
  const hex = normaliseHex(text.value);
  if (!hex) {
    control.setError(t("common.form.colour.invalid"));
    return;
  }
  control.setError(undefined);
  text.value = hex;
  set(hex);
}

/** For text and tags: the contrast on white (4.5 : 1 at least). */
const contrast = computed(() => {
  const rgb = value.value ? hexToRgb(value.value) : null;
  const ratio = rgb ? contrastRatio(rgb, { r: 255, g: 255, b: 255 }) : 0;
  const shown = formatNumber(Math.floor(ratio * 10) / 10, locale.value, {
    minFractionDigits: 1,
    maxFractionDigits: 1,
  });
  const low = ratio < 4.5;
  return {
    low,
    text: low
      ? t("common.form.colour.contrastLow", { ratio: shown })
      : t("common.form.colour.contrastOk", { ratio: shown }),
  };
});

const selectedName = computed(() => {
  const swatch = props.swatches.find((item) => normaliseHex(item.value) === value.value);
  return swatch?.label ?? (value.value ? t("common.form.colour.custom", { hex: value.value }) : "");
});
</script>

<template>
  <div
    class="colour-picker"
    :data-display="props.display"
    :data-fluid="control.fluid.value || undefined"
  >
    <ColourPanel
      v-if="props.display === 'swatches'"
      :model-value="value"
      :swatches="props.swatches"
      :custom="props.custom"
      :contrast="props.contrast"
      :label="label"
      :disabled="locked"
      :invalid="control.invalid.value"
      :described-by="control.describedBy.value"
      @update:model-value="set"
    />

    <FieldBox
      v-else-if="props.display === 'field'"
      :id="control.id.value"
      ref="box"
      :size="control.size.value"
      :variant="control.variant.value"
      :invalid="control.invalid.value"
      :disabled="control.disabled.value"
      :readonly="control.readonly.value"
      :filled="text !== ''"
      :label="control.label.value"
      :label-id="control.field?.labelId"
      :label-position="control.labelPosition.value"
      :float-placement="control.floatPlacement.value"
      :required="control.required.value"
      :fluid="control.fluid.value"
      mono
      :style="
        !control.fluid.value
          ? {
              // The whole code (7 mono characters and the caret), the preview,
              // the chevron and the gaps between them; less when the
              // container is narrower.
              width:
                'calc(8ch + 2 * var(--field-pad) + var(--size-swatch-width) + var(--size-icon-l) + 3 * var(--space-2))',
              maxWidth: '100%',
            }
          : undefined
      "
    >
      <template #leading>
        <span
          class="colour-picker-preview"
          :style="{ '--swatch-colour': value ?? 'transparent' }"
        />
      </template>
      <input
        :id="control.id.value"
        v-model="text"
        class="field-box-input"
        type="text"
        spellcheck="false"
        autocomplete="off"
        maxlength="7"
        placeholder="#000000"
        :name="props.name"
        :disabled="control.disabled.value"
        :readonly="control.readonly.value"
        :required="control.required.value"
        :aria-required="control.required.value || undefined"
        :aria-invalid="control.invalid.value || undefined"
        :aria-describedby="control.describedBy.value"
        :aria-label="control.ariaLabel.value"
        @input="maskText"
        @blur="commitText"
        @keydown.enter.prevent="commitText"
      />
      <template #trailing>
        <button
          v-if="!control.readonly.value"
          ref="button"
          type="button"
          class="colour-picker-open"
          aria-haspopup="dialog"
          :aria-expanded="open"
          :aria-controls="open ? panelId : undefined"
          :aria-label="t('common.form.colour.open')"
          :disabled="control.disabled.value"
          @click="setOpen(!open)"
        >
          <Icon name="expand_more" size="l" />
        </button>
      </template>
    </FieldBox>

    <button
      v-else
      :id="control.id.value"
      ref="compact"
      type="button"
      class="colour-picker-compact"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-controls="open ? panelId : undefined"
      :aria-label="selectedName ? `${label}: ${selectedName}` : label"
      :aria-describedby="control.describedBy.value"
      :disabled="control.disabled.value"
      :data-invalid="control.invalid.value || undefined"
      @click="setOpen(!open)"
    >
      <span class="colour-picker-preview" :style="{ '--swatch-colour': value ?? 'transparent' }" />
      <Icon name="expand_more" size="m" />
    </button>

    <input
      v-if="props.name && props.display !== 'field'"
      type="hidden"
      :name="props.name"
      :value="value ?? ''"
    />

    <FieldPanel
      v-if="props.display !== 'swatches'"
      :id="panelId"
      :open="open"
      :anchor="anchor"
      :title="label"
      :match-width="false"
      role="dialog"
      :label="label"
      @update:open="(next: boolean) => setOpen(next)"
      @dismiss="onDismiss"
    >
      <ColourPanel
        ref="panel"
        :model-value="value"
        :swatches="props.swatches"
        :custom="props.custom"
        :contrast="props.contrast"
        :label="label"
        @update:model-value="set"
        @pick="onPick"
      />
    </FieldPanel>
    <p
      v-if="props.contrast && props.display !== 'swatches' && value"
      class="colour-picker-contrast"
      :data-low="contrast.low || undefined"
    >
      <Icon :name="contrast.low ? 'warning' : 'check_circle'" size="s" filled />{{ contrast.text }}
    </p>
  </div>
</template>

<style scoped lang="scss" src="./ColourPicker.scss"></style>
