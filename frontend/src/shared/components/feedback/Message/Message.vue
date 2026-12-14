<script setup lang="ts">
// Message (09.01): tells the user something about the page, a section or a
// form, in place, and stays until it no longer applies. Five severities;
// normal (tint, 3 px edge), outlined, subtle (icon and text in the severity
// colour, no box: under a field) or contrast; three sizes. Severity never
// relies on colour: a filled icon, and a hidden "Warning:" before the text.
// Errors and warnings are role alert, the rest role status.
//
// Optional: a title, an action link, up to two small buttons (actions slot,
// under the text, primary on the right), a × for informational messages,
// a life (a 4 px bar, paused on hover and focus) for confirmations. In a
// form the same message sums up the errors on submit: it takes focus, and
// links move focus to each field. Appears in 160 (fade, 4 px down); closes
// in 120 (fade) while its height closes in 160, then emits close.
import { computed, onMounted, ref } from "vue";
import type { IconName } from "@/icon-names";

import { textSegments, useTexts } from "@shared/composables";
import { Button, Icon } from "@shared/components/primitives";

import { LifeBar, type LifeTone } from "../LifeBar";

import type { MessageField, MessageProps, MessageSeverity } from "./Message.types";

const props = withDefaults(defineProps<MessageProps>(), {
  severity: "info",
  variant: "normal",
  size: "m",
  title: undefined,
  text: undefined,
  icon: undefined,
  closable: false,
  life: undefined,
  action: undefined,
  fields: undefined,
  focus: false,
});

const emit = defineEmits<{
  /** Closed by ×, or its life ran out (after the close animation). */
  close: [];
}>();

const { t, locale } = useTexts(() => props.texts);

// The fields as the locale joins a list ("A, B and C"), each one a link.
const fieldList = computed(() => {
  const fields = props.fields ?? [];
  let at = 0;
  return new Intl.ListFormat(locale.value, { style: "long", type: "conjunction" })
    .formatToParts(fields.map((field) => field.label))
    .map((part) =>
      part.type === "element" ? { field: fields[at++] } : { text: part.value, field: undefined },
    );
});
const root = ref<HTMLElement>();
const visible = ref(true);
const paused = ref(false);

const icons: Record<MessageSeverity, IconName> = {
  info: "info",
  success: "check_circle",
  warning: "warning",
  danger: "error",
  help: "help",
};

const urgent = computed(() => props.severity === "danger" || props.severity === "warning");
const iconName = computed(() => {
  if (props.icon === false) return undefined;
  if (props.icon) return props.icon;
  return props.variant === "contrast" ? "notifications" : icons[props.severity];
});
const iconSize = computed(() => {
  if (props.variant === "subtle" || props.size === "s") return "s";
  return props.size === "l" ? "xl" : "l";
});
const closable = computed(() => props.closable && !urgent.value);
const life = computed(() => (urgent.value ? undefined : props.life));
const lifeTone = computed<LifeTone>(() =>
  props.severity === "help" ? "info" : (props.severity as LifeTone),
);

function close(): void {
  visible.value = false;
}

function focusField(field: MessageField): void {
  const element = document.getElementById(field.id);
  element?.focus();
  element?.scrollIntoView?.({ block: "center" });
}

onMounted(() => {
  if (props.focus) root.value?.focus();
});
</script>

<template>
  <Transition name="message" appear @after-leave="emit('close')">
    <div v-if="visible" class="message-wrap">
      <div
        ref="root"
        class="message"
        :role="urgent ? 'alert' : 'status'"
        :data-severity="props.severity"
        :data-variant="props.variant"
        :data-size="props.size"
        :tabindex="props.focus ? -1 : undefined"
        @pointerenter="paused = true"
        @pointerleave="paused = false"
        @focusin="paused = true"
        @focusout="paused = false"
      >
        <Icon v-if="iconName" class="message-icon" :name="iconName" :size="iconSize" filled />
        <div class="message-content">
          <p v-if="props.title" class="message-title">
            <span class="message-severity">{{ t(`common.severity.${props.severity}`) }}</span>
            {{ props.title }}
          </p>
          <p class="message-text">
            <span v-if="!props.title" class="message-severity">{{
              t(`common.severity.${props.severity}`)
            }}</span>
            <slot>{{ props.text }}</slot>
            <template v-if="props.fields?.length">
              {{ " " }}
              <template
                v-for="(part, index) in textSegments(t, 'common.message.fields', ['list'])"
                :key="index"
              >
                <template v-if="part.slot">
                  <template v-for="(item, at) in fieldList" :key="at">
                    <a
                      v-if="item.field"
                      class="message-link"
                      :href="`#${item.field.id}`"
                      @click.prevent="focusField(item.field)"
                      >{{ item.field.label }}</a
                    >
                    <template v-else>{{ item.text }}</template>
                  </template>
                </template>
                <template v-else>{{ part.text }}</template>
              </template>
            </template>
            <template v-if="props.action">
              {{ " "
              }}<a
                class="message-link"
                :href="props.action.href ?? '#'"
                @click="
                  (event: MouseEvent) => {
                    if (props.action?.run) {
                      event.preventDefault();
                      props.action.run();
                    }
                  }
                "
                >{{ props.action.label }}</a
              >
            </template>
          </p>
          <div v-if="$slots.actions" class="message-actions"><slot name="actions" /></div>
        </div>
        <Button
          v-if="closable"
          class="message-close"
          :label="t('common.close')"
          icon="close"
          icon-only
          fill="text"
          size="s"
          @click="close"
        />
        <LifeBar
          v-if="life"
          class="message-life"
          :duration="life"
          :tone="lifeTone"
          :paused="paused"
          @end="close"
        />
      </div>
    </div>
  </Transition>
</template>

<style scoped lang="scss" src="./Message.scss"></style>
