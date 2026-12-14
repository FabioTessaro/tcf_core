<script setup lang="ts">
// Stepper (06.08): where the user is in a task of 3–6 steps, and a way back
// to the steps already reached. Done steps get a tick and an ink line to the
// next; the current step is the only accent; a step with errors keeps a red
// marker and its count until fixed; optional steps say so and can be
// skipped with Next. Markers 24 square (20 on phones), mono 11 / 700;
// labels 12 / 500 (600 current). Linear by default: only reached steps
// open and Next checks the current one (validate); non-linear when steps
// are independent. An <ol> with aria-current="step"; hidden text says
// completed, has errors, optional. Changing step announces "Step 3 of 4,
// Quality" and moves focus to the step's first field.
//
// Vertical: each step's fields inline; finished steps collapse to a
// one-line summary with Edit. Process bar: slanted segments joined at 10°,
// a status for dashboards, not navigation. On phones: "Step 3 of 4 ·
// Quality", a slim slanted bar, one step per screen, Back and Next in a
// bottom bar; the system back button goes to the previous step.
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, ref, watch } from "vue";

import { announce, usePhone, useTexts } from "@shared/composables";
import { formatNumber } from "@shared/utils";

import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";

import type { StepItem, StepperProps, StepValue } from "./Stepper.types";

const props = withDefaults(defineProps<StepperProps>(), {
  modelValue: undefined,
  layout: "horizontal",
  slanted: false,
  linear: true,
  completed: undefined,
  validate: undefined,
  actions: true,
  finishLabel: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: StepValue];
  /** Next on the last step. */
  finish: [];
}>();

const slots = defineSlots<
  Record<string, (scope: { step: StepItem; next: () => void; back: () => void }) => unknown> & {
    step?: (scope: { step: StepItem; next: () => void; back: () => void }) => unknown;
  }
>();

const { t, locale } = useTexts(() => props.texts);
const number = (value: number) => formatNumber(value, locale.value);
const uid = `stepper-${getCurrentInstance()?.uid ?? 0}`;
const phone = usePhone();
const content = ref<HTMLElement>();
const setContent = (element: unknown) => {
  if (element instanceof HTMLElement) content.value = element;
};

const local = ref<StepValue | undefined>(props.modelValue ?? props.steps[0]?.value);
watch(
  () => props.modelValue,
  (value) => {
    if (value !== undefined) local.value = value;
  },
);
const index = computed(() =>
  Math.max(
    0,
    props.steps.findIndex((step) => step.value === local.value),
  ),
);
const current = computed(() => props.steps[index.value]);
const reached = ref(index.value);
watch(index, (value) => (reached.value = Math.max(reached.value, value)));

function isDone(step: StepItem, at: number): boolean {
  if (props.completed) return props.completed.includes(step.value);
  return at < index.value || (at <= reached.value && at !== index.value && !props.linear);
}

function state(step: StepItem, at: number): "error" | "current" | "done" | "upcoming" | "disabled" {
  if (step.disabled) return "disabled";
  if (step.errors) return "error";
  if (at === index.value) return "current";
  if (isDone(step, at)) return "done";
  return "upcoming";
}

const canOpen = (step: StepItem, at: number) =>
  !step.disabled && at !== index.value && (!props.linear || at <= reached.value);

// --- Moving ---------------------------------------------------------------------------

let historyDepth = 0;

function go(at: number, viaHistory = false): void {
  const step = props.steps.at(at);
  if (!step) return;
  const forward = at > index.value;
  local.value = step.value;
  emit("update:modelValue", step.value);
  announce(
    t("common.stepper.announce", { n: at + 1, total: props.steps.length, label: step.label }),
  );
  // Phones: each step forward is a history entry, so back goes to the previous step.
  if (phone.value && forward && !viaHistory) {
    history.pushState({ ...(history.state as object | null), tcfStep: `${uid}-${at}` }, "");
    historyDepth += 1;
  }
  void nextTick(() => {
    const field = content.value?.querySelector<HTMLElement>(
      "input:not([type='hidden']), select, textarea, [tabindex='0'], button",
    );
    (field ?? content.value)?.focus();
  });
}

async function next(): Promise<void> {
  const step = current.value;
  if (!step) return;
  if (props.validate && !(await props.validate(step.value))) return;
  if (index.value >= props.steps.length - 1) {
    emit("finish");
    return;
  }
  let at = index.value + 1;
  while (props.steps.at(at)?.disabled) at += 1;
  go(at);
}

function back(): void {
  if (index.value === 0) return;
  if (phone.value && historyDepth > 0) {
    history.back();
    return;
  }
  let at = index.value - 1;
  while (at > 0 && props.steps.at(at)?.disabled) at -= 1;
  go(at);
}

function onPopstate(): void {
  if (historyDepth <= 0) return;
  historyDepth -= 1;
  let at = index.value - 1;
  while (at > 0 && props.steps.at(at)?.disabled) at -= 1;
  go(Math.max(0, at), true);
}
window.addEventListener("popstate", onPopstate);
onBeforeUnmount(() => window.removeEventListener("popstate", onPopstate));

function open(step: StepItem, at: number): void {
  if (canOpen(step, at)) go(at);
}

const stepSlot = (step: StepItem) => slots[String(step.value)] ?? slots.step;
const hasContent = computed(() => props.steps.some((step) => Boolean(stepSlot(step))));
const isLast = computed(() => index.value >= props.steps.length - 1);
const nextLabel = computed(() =>
  isLast.value ? (props.finishLabel ?? t("common.stepper.finish")) : t("common.stepper.next"),
);

function hidden(step: StepItem, at: number): string {
  const parts: string[] = [];
  const kind = state(step, at);
  if (kind === "done") parts.push(t("common.stepper.completed"));
  if (step.errors) parts.push(t("common.stepper.errors", { count: step.errors }, step.errors));
  if (step.optional) parts.push(t("common.stepper.optional"));
  return parts.length ? `, ${parts.join(", ")}` : "";
}

defineExpose({ next, back, go });
</script>

<template>
  <div
    class="stepper"
    :data-layout="phone && props.layout !== 'process' ? 'mobile' : props.layout"
    :data-slanted="props.slanted || undefined"
  >
    <!-- Phones: the counter and a slim slanted bar. -->
    <template v-if="phone && props.layout !== 'process'">
      <div class="stepper-mobile-head">
        <p class="stepper-counter">
          {{ t("common.stepper.counter", { n: index + 1, total: props.steps.length })
          }}<span v-if="current"> · {{ current.label }}</span>
        </p>
        <ol class="stepper-segments" :aria-label="props.label">
          <li
            v-for="(step, at) in props.steps"
            :key="step.value"
            class="stepper-segment"
            :data-state="state(step, at)"
            :aria-current="at === index ? 'step' : undefined"
          >
            <span class="stepper-sr">{{ step.label }}{{ hidden(step, at) }}</span>
          </li>
        </ol>
      </div>
    </template>

    <!-- Process bar: a status. -->
    <ol v-else-if="props.layout === 'process'" class="stepper-process" :aria-label="props.label">
      <li
        v-for="(step, at) in props.steps"
        :key="step.value"
        class="stepper-process-step"
        :data-state="state(step, at)"
        :aria-current="at === index ? 'step' : undefined"
      >
        <span>{{ number(at + 1) }} · {{ step.label }}</span>
        <span class="stepper-sr">{{ hidden(step, at) }}</span>
      </li>
    </ol>

    <!-- Steps: horizontal, below or vertical. -->
    <ol v-else class="stepper-list" :aria-label="props.label">
      <li
        v-for="(step, at) in props.steps"
        :key="step.value"
        class="stepper-step"
        :data-state="state(step, at)"
        :data-reachable="canOpen(step, at) || undefined"
        :aria-current="at === index ? 'step' : undefined"
      >
        <component
          :is="canOpen(step, at) ? 'button' : 'div'"
          class="stepper-head"
          :type="canOpen(step, at) ? 'button' : undefined"
          @click="open(step, at)"
        >
          <span class="stepper-marker" aria-hidden="true">
            <Icon v-if="state(step, at) === 'error'" name="priority_high" size="s" />
            <Icon v-else-if="state(step, at) === 'done'" name="check" size="s" />
            <template v-else>{{ number(at + 1) }}</template>
          </span>
          <span class="stepper-text">
            <span class="stepper-label"
              >{{ step.label }}<span class="stepper-sr">{{ hidden(step, at) }}</span></span
            >
            <span v-if="step.errors" class="stepper-note" data-error aria-hidden="true">{{
              t("common.stepper.errors", { count: step.errors }, step.errors)
            }}</span>
            <span v-else-if="step.optional" class="stepper-note" aria-hidden="true">{{
              t("common.stepper.optionalNote")
            }}</span>
            <span
              v-if="props.layout === 'vertical' && state(step, at) === 'done' && step.summary"
              class="stepper-summary"
              >{{ step.summary }}</span
            >
          </span>
          <span
            v-if="props.layout === 'vertical' && canOpen(step, at) && state(step, at) === 'done'"
            class="stepper-edit"
            >{{ t("common.stepper.edit") }}</span
          >
        </component>
        <span v-if="at < props.steps.length - 1" class="stepper-connector" aria-hidden="true" />
        <div
          v-if="props.layout === 'vertical' && at === index && stepSlot(step)"
          :id="`${uid}-content`"
          :ref="setContent"
          class="stepper-content"
          tabindex="-1"
        >
          <component :is="stepSlot(step)" :step="step" :next="next" :back="back" />
          <div v-if="props.actions" class="stepper-actions">
            <Button v-if="index > 0" :label="t('common.stepper.back')" fill="text" @click="back" />
            <Button :label="nextLabel" severity="primary" fill="solid" @click="next" />
          </div>
        </div>
      </li>
    </ol>

    <div
      v-if="
        (phone || props.layout !== 'vertical') &&
        props.layout !== 'process' &&
        current &&
        hasContent
      "
      :ref="setContent"
      class="stepper-content"
      tabindex="-1"
    >
      <Transition name="stepper-step" mode="out-in">
        <div :key="current.value">
          <component :is="stepSlot(current)" :step="current" :next="next" :back="back" />
        </div>
      </Transition>
      <div v-if="props.actions && !phone" class="stepper-actions">
        <Button v-if="index > 0" :label="t('common.stepper.back')" fill="text" @click="back" />
        <Button :label="nextLabel" severity="primary" fill="solid" @click="next" />
      </div>
    </div>

    <div v-if="phone && props.layout !== 'process'" class="stepper-bottom-bar">
      <Button :label="t('common.stepper.back')" :disabled="index === 0" @click="back" />
      <Button :label="nextLabel" severity="primary" fill="solid" full-width @click="next" />
    </div>
  </div>
</template>

<style scoped lang="scss" src="./Stepper.scss"></style>
