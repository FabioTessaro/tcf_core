<script setup lang="ts">
// Confirm popup (08.03): a light confirmation attached to the button that
// triggered it, for quick, local, reversible actions on one object
// (removing a row, resetting filters); anything wider or irreversible is a
// confirm dialog. 4 from the trigger, aligned to its edge, flipping above
// when there is no room; no arrow, no scrim. The message (≤ 2 lines), then a
// text Cancel and a solid button repeating the verb. Focus starts on
// Cancel; Escape or a press outside cancels and Escape returns focus to the
// trigger, which stays pressed while it is open. role alertdialog, named by
// the message. On phones: a bottom sheet over a scrim, buttons full width.
import { computed, getCurrentInstance, ref } from "vue";

import { useTexts } from "@shared/composables";
import { Button, Icon } from "@shared/components/primitives";

import { Popover, type PopoverTriggerProps } from "../Popover";

import type { ConfirmPopupProps } from "./ConfirmPopup.types";

const props = withDefaults(defineProps<ConfirmPopupProps>(), {
  open: false,
  cancelLabel: undefined,
  tone: "primary",
  icon: undefined,
  anchor: undefined,
});

const emit = defineEmits<{
  "update:open": [open: boolean];
  confirm: [];
  cancel: [];
}>();

defineSlots<{
  trigger?: (scope: { props: PopoverTriggerProps; open: boolean }) => unknown;
}>();

const { t } = useTexts(() => props.texts);
const uid = `confirm-${getCurrentInstance()?.uid ?? 0}`;
const cancelButton = ref<{ $el: HTMLElement }>();

const iconName = computed(() => {
  if (props.icon === false) return undefined;
  return props.icon ?? (props.tone === "danger" ? "warning" : "help");
});

function cancel(): void {
  emit("cancel");
  emit("update:open", false);
}

function confirm(): void {
  emit("confirm");
  emit("update:open", false);
}

function onUpdate(open: boolean): void {
  if (open) emit("update:open", true);
  else cancel();
}
</script>

<template>
  <Popover
    :open="props.open"
    :label="props.message"
    role="alertdialog"
    :anchor="props.anchor"
    :initial-focus="() => cancelButton?.$el"
    @update:open="onUpdate"
  >
    <template v-if="$slots.trigger" #trigger="scope">
      <slot name="trigger" v-bind="scope" />
    </template>
    <div class="confirm-popup" :data-tone="props.tone">
      <p :id="`${uid}-message`" class="confirm-popup-message">
        <Icon v-if="iconName" class="confirm-popup-icon" :name="iconName" size="l" filled />
        <span>{{ props.message }}</span>
      </p>
      <div class="confirm-popup-actions">
        <Button
          ref="cancelButton"
          :label="props.cancelLabel ?? t('common.cancel')"
          fill="text"
          size="s"
          @click="cancel"
        />
        <Button
          :label="props.confirmLabel"
          :severity="props.tone"
          fill="solid"
          size="s"
          @click="confirm"
        />
      </div>
    </div>
  </Popover>
</template>

<style scoped lang="scss" src="./ConfirmPopup.scss"></style>
