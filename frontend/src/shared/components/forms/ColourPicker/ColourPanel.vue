<script setup lang="ts">
// The colour picker's content (05.24): preset swatches first (a radio group
// of buttons named by colour, cut at 10°; chosen: a 2 px gap and a 2 px
// accent ring with the same slant). The free picker, when allowed: a
// saturation and brightness area (210 × 110; full width × 160 on phones)
// and a hue bar, each a slider for the keyboard and taking drags, and the
// value as HEX or, toggled, RGB. With contrast, the ratio on white.
import { computed, ref, watch } from "vue";

import { useFieldId, usePointerDrag, useTexts } from "@shared/composables";
import {
  contrastRatio,
  formatNumber,
  hexToRgb,
  hsvToRgb,
  normaliseHex,
  rgbToHex,
  rgbToHsv,
  type Hsv,
  type Rgb,
} from "@shared/utils";

import type { ColourSwatch } from "./ColourPicker.types";

const props = withDefaults(
  defineProps<{
    modelValue?: string | null;
    swatches?: readonly ColourSwatch[];
    custom?: boolean;
    contrast?: boolean;
    /** Names the swatches' group. */
    label: string;
    disabled?: boolean;
    invalid?: boolean;
    describedBy?: string;
  }>(),
  {
    modelValue: null,
    swatches: () => [],
    custom: false,
    contrast: false,
    disabled: false,
    invalid: false,
    describedBy: undefined,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
  /** A swatch was chosen (the popover may close). */
  pick: [value: string];
}>();

const { t, locale } = useTexts();
const id = useFieldId("colour");
const swatchButtons = ref<HTMLButtonElement[]>([]);
const area = ref<HTMLElement>();
const hueBar = ref<HTMLElement>();

const value = computed(() => (props.modelValue ? normaliseHex(props.modelValue) : null));

// --- Swatches ----------------------------------------------------------------------------

/** The presets, and the chosen colour when it is none of them. */
const shownSwatches = computed<ColourSwatch[]>(() => {
  const list = props.swatches.map((swatch) => ({
    ...swatch,
    value: normaliseHex(swatch.value) ?? swatch.value,
  }));
  if (value.value && !list.some((swatch) => swatch.value === value.value)) {
    list.push({ value: value.value, label: t("common.form.colour.custom", { hex: value.value }) });
  }
  return list;
});
const chosenIndex = computed(() =>
  shownSwatches.value.findIndex((swatch) => swatch.value === value.value),
);

function choose(hex: string, fromSwatch = false): void {
  if (props.disabled) return;
  emit("update:modelValue", hex);
  if (fromSwatch) emit("pick", hex);
}

function onSwatchKeydown(event: KeyboardEvent, index: number): void {
  const steps = new Map([
    ["ArrowRight", 1],
    ["ArrowDown", 1],
    ["ArrowLeft", -1],
    ["ArrowUp", -1],
  ]);
  const step = steps.get(event.key);
  if (step === undefined) return;
  event.preventDefault();
  const count = shownSwatches.value.length;
  const next = (index + step + count) % count;
  const swatch = shownSwatches.value.at(next);
  if (!swatch) return;
  emit("update:modelValue", swatch.value);
  swatchButtons.value.at(next)?.focus();
}

// --- The free picker --------------------------------------------------------------------

const hsv = ref<Hsv>({ h: 220, s: 0.8, v: 0.8 });

watch(
  value,
  (hex) => {
    const rgb = hex ? hexToRgb(hex) : null;
    if (!rgb) return;
    // Keep the hue while the colour is grey (no saturation or no brightness).
    if (rgbToHex(hsvToRgb(hsv.value)) === hex) return;
    const next = rgbToHsv(rgb);
    hsv.value = next.s === 0 || next.v === 0 ? { ...next, h: hsv.value.h } : next;
  },
  { immediate: true },
);

function setHsv(next: Partial<Hsv>): void {
  hsv.value = {
    h: Math.min(360, Math.max(0, next.h ?? hsv.value.h)),
    s: Math.min(1, Math.max(0, next.s ?? hsv.value.s)),
    v: Math.min(1, Math.max(0, next.v ?? hsv.value.v)),
  };
  choose(rgbToHex(hsvToRgb(hsv.value)));
}

const areaDrag = usePointerDrag(area, {
  onStart: (point) => {
    if (props.disabled) return false;
    setHsv({ s: point.x, v: 1 - point.y });
    area.value?.focus();
    return true;
  },
  onMove: (point) => setHsv({ s: point.x, v: 1 - point.y }),
});

const hueDrag = usePointerDrag(hueBar, {
  onStart: (point) => {
    if (props.disabled) return false;
    setHsv({ h: point.x * 360 });
    hueBar.value?.focus();
    return true;
  },
  onMove: (point) => setHsv({ h: point.x * 360 }),
});

function onAreaKeydown(event: KeyboardEvent): void {
  const step = event.shiftKey ? 0.1 : 0.01;
  const moves = new Map<string, Partial<Hsv>>([
    ["ArrowRight", { s: hsv.value.s + step }],
    ["ArrowLeft", { s: hsv.value.s - step }],
    ["ArrowUp", { v: hsv.value.v + step }],
    ["ArrowDown", { v: hsv.value.v - step }],
    ["Home", { s: 0 }],
    ["End", { s: 1 }],
    ["PageUp", { v: 1 }],
    ["PageDown", { v: 0 }],
  ]);
  const move = moves.get(event.key);
  if (!move) return;
  event.preventDefault();
  setHsv(move);
}

function onHueKeydown(event: KeyboardEvent): void {
  const step = event.shiftKey ? 10 : 1;
  const moves = new Map<string, number>([
    ["ArrowRight", hsv.value.h + step],
    ["ArrowUp", hsv.value.h + step],
    ["ArrowLeft", hsv.value.h - step],
    ["ArrowDown", hsv.value.h - step],
    ["Home", 0],
    ["End", 360],
  ]);
  const hue = moves.get(event.key);
  if (hue === undefined) return;
  event.preventDefault();
  setHsv({ h: hue });
}

const percent = (fraction: number) => Math.round(fraction * 100);
const areaText = computed(() =>
  t("common.form.colour.value", {
    saturation: percent(hsv.value.s),
    brightness: percent(hsv.value.v),
  }),
);
const hueColour = computed(() => rgbToHex(hsvToRgb({ h: hsv.value.h, s: 1, v: 1 })));

// --- Values ---------------------------------------------------------------------------

const format = ref<"hex" | "rgb">("hex");
const hexText = ref("");
const hexError = ref(false);
const rgb = computed<Rgb>(
  () => (value.value ? hexToRgb(value.value) : null) ?? { r: 0, g: 0, b: 0 },
);

watch(
  value,
  (hex) => {
    hexText.value = hex ?? "";
    hexError.value = false;
  },
  { immediate: true },
);

function commitHex(): void {
  const hex = normaliseHex(hexText.value);
  hexError.value = !hex && hexText.value.trim() !== "";
  if (hex) choose(hex);
}

function setChannel(channel: keyof Rgb, event: Event): void {
  const number = Number((event.target as HTMLInputElement).value);
  if (!Number.isFinite(number)) return;
  choose(rgbToHex({ ...rgb.value, [channel]: Math.min(255, Math.max(0, Math.round(number))) }));
}

const channels = computed(() => [
  { key: "r" as const, label: t("common.form.colour.red") },
  { key: "g" as const, label: t("common.form.colour.green") },
  { key: "b" as const, label: t("common.form.colour.blue") },
]);

const ratio = computed(() =>
  value.value ? contrastRatio(rgb.value, { r: 255, g: 255, b: 255 }) : 0,
);
const ratioText = computed(() => {
  const shown = formatNumber(Math.floor(ratio.value * 10) / 10, locale.value, {
    minFractionDigits: 1,
    maxFractionDigits: 1,
  });
  return ratio.value < 4.5
    ? t("common.form.colour.contrastLow", { ratio: shown })
    : t("common.form.colour.contrastOk", { ratio: shown });
});

defineExpose({
  focus: () => (swatchButtons.value.at(Math.max(0, chosenIndex.value)) ?? area.value)?.focus(),
});
</script>

<template>
  <div class="colour-panel" :data-disabled="props.disabled || undefined">
    <div
      v-if="shownSwatches.length"
      class="colour-panel-swatches"
      role="radiogroup"
      :aria-label="props.custom ? t('common.form.colour.swatches') : props.label"
      :aria-describedby="props.describedBy"
      :aria-invalid="props.invalid || undefined"
    >
      <button
        v-for="(swatch, index) in shownSwatches"
        :key="swatch.value"
        :ref="(element) => element && (swatchButtons[index] = element as HTMLButtonElement)"
        type="button"
        class="colour-panel-swatch"
        role="radio"
        :aria-checked="swatch.value === value"
        :aria-label="swatch.label"
        :tabindex="index === (chosenIndex >= 0 ? chosenIndex : 0) ? 0 : -1"
        :disabled="props.disabled"
        :style="{ '--swatch-colour': swatch.value }"
        @click="choose(swatch.value, true)"
        @keydown="onSwatchKeydown($event, index)"
      />
    </div>
    <template v-if="props.custom">
      <div
        ref="area"
        class="colour-panel-area"
        role="slider"
        :tabindex="props.disabled ? -1 : 0"
        :aria-label="t('common.form.colour.area')"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="percent(hsv.s)"
        :aria-valuetext="areaText"
        :aria-disabled="props.disabled || undefined"
        :style="{ '--hue-colour': hueColour }"
        @pointerdown="areaDrag.onPointerdown"
        @keydown="onAreaKeydown"
      >
        <span
          class="colour-panel-handle"
          :style="{
            left: `${hsv.s * 100}%`,
            top: `${(1 - hsv.v) * 100}%`,
            '--swatch-colour': value ?? '#000000',
          }"
        />
      </div>
      <div
        ref="hueBar"
        class="colour-panel-hue"
        role="slider"
        :tabindex="props.disabled ? -1 : 0"
        :aria-label="t('common.form.colour.hue')"
        aria-valuemin="0"
        aria-valuemax="360"
        :aria-valuenow="Math.round(hsv.h)"
        :aria-valuetext="`${Math.round(hsv.h)}°`"
        :aria-disabled="props.disabled || undefined"
        @pointerdown="hueDrag.onPointerdown"
        @keydown="onHueKeydown"
      >
        <span class="colour-panel-hue-handle" :style="{ left: `${(hsv.h / 360) * 100}%` }" />
      </div>
      <div class="colour-panel-values">
        <button
          type="button"
          class="colour-panel-format"
          :aria-label="`${t('common.form.colour.format')}: ${format === 'hex' ? t('common.form.colour.hex') : t('common.form.colour.rgb')}`"
          :disabled="props.disabled"
          @click="format = format === 'hex' ? 'rgb' : 'hex'"
        >
          {{ format === "hex" ? t("common.form.colour.hex") : t("common.form.colour.rgb") }}
        </button>
        <input
          v-if="format === 'hex'"
          v-model="hexText"
          class="colour-panel-input"
          type="text"
          spellcheck="false"
          autocomplete="off"
          maxlength="7"
          :aria-label="t('common.form.colour.hex')"
          :aria-invalid="hexError || undefined"
          :aria-describedby="hexError ? `${id}-hex-error` : undefined"
          :disabled="props.disabled"
          @blur="commitHex"
          @keydown.enter.prevent="commitHex"
        />
        <template v-else>
          <input
            v-for="channel in channels"
            :key="channel.key"
            class="colour-panel-input"
            data-channel
            type="number"
            min="0"
            max="255"
            :value="rgb[channel.key]"
            :aria-label="channel.label"
            :disabled="props.disabled"
            @change="setChannel(channel.key, $event)"
          />
        </template>
        <span class="colour-panel-preview" :style="{ '--swatch-colour': value ?? 'transparent' }" />
      </div>
      <p v-if="hexError" :id="`${id}-hex-error`" class="colour-panel-error">
        {{ t("common.form.colour.invalid") }}
      </p>
    </template>
    <p
      v-if="props.contrast && value"
      class="colour-panel-contrast"
      :data-low="ratio < 4.5 || undefined"
    >
      <span class="colour-panel-sample" :style="{ background: value }" aria-hidden="true" />{{
        ratioText
      }}
    </p>
  </div>
</template>

<style scoped lang="scss" src="./ColourPanel.scss"></style>
