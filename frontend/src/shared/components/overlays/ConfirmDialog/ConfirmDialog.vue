<script setup lang="ts">
// Confirm dialog (08.02): a small modal asking one question before an
// action that matters; it blocks the page until answered. The buttons say
// what will happen: Cancel, then the verb ("Delete"), never Yes / No. No ×:
// a button or Escape (= Cancel) answers. Focus starts on Cancel for
// destructive actions, on the action otherwise; it is trapped, and returns
// to the trigger. Irreversible actions can ask to type a name first; a
// "Don't ask again today" option may sit above the buttons. 320–400 wide
// (the screen less 24 on phones, buttons sharing the width, stacked with
// the action on top when a label does not fit). role alertdialog, named by
// the title and described by the message. Opened from code through the
// dialog host (askConfirm) or placed with v-model:open; never from another
// dialog.
import { computed, getCurrentInstance, nextTick, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import {
  provideLayer,
  useDialogReturnFocus,
  useFocusTrap,
  useLayerTarget,
  useScrollLock,
} from "@shared/composables";
import { Button, Icon } from "@shared/components/primitives";

import { Checkbox } from "../../forms/Checkbox";
import { InputText } from "../../forms/InputText";

import type { ConfirmDialogProps, ConfirmResult } from "./ConfirmDialog.types";

const props = withDefaults(defineProps<ConfirmDialogProps>(), {
  open: false,
  cancelLabel: undefined,
  tone: "primary",
  icon: undefined,
  typeToConfirm: undefined,
  dontAsk: false,
});

const emit = defineEmits<{
  "update:open": [open: boolean];
  confirm: [result: ConfirmResult];
  cancel: [];
  /** For the dialog host: the result, given only on confirm. */
  close: [result: ConfirmResult];
  "after-leave": [];
}>();

const { t } = useI18n();
const uid = `confirm-${getCurrentInstance()?.uid ?? 0}`;
const teleportTo = useLayerTarget();
const hostReturnFocus = useDialogReturnFocus();

const layer = ref<HTMLElement>();
const panel = ref<HTMLElement>();
const cancelButton = ref<{ $el: HTMLElement }>();
const confirmButton = ref<{ $el: HTMLElement }>();
provideLayer(layer);

const typed = ref("");
const skip = ref(false);
const unlocked = computed(() => !props.typeToConfirm || typed.value.trim() === props.typeToConfirm);
const iconName = computed(() => {
  if (props.icon === false) return undefined;
  return props.icon ?? (props.tone === "danger" ? "warning" : "help");
});

const trap = useFocusTrap(panel, {
  onEscape: () => cancel(),
  initialFocus: () => {
    if (props.typeToConfirm) return panel.value?.querySelector<HTMLElement>("input") ?? undefined;
    return (props.tone === "danger" ? cancelButton.value : confirmButton.value)?.$el;
  },
  returnFocus: false,
});
const scroll = useScrollLock();
let opener: HTMLElement | null = null;

function cancel(): void {
  emit("cancel");
  emit("update:open", false);
}

function confirm(): void {
  if (!unlocked.value) return;
  const result: ConfirmResult = { confirmed: true, dontAsk: skip.value };
  emit("confirm", result);
  emit("close", result);
  emit("update:open", false);
}

watch(
  () => props.open,
  async (open) => {
    if (open) {
      opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      typed.value = "";
      skip.value = false;
      await nextTick();
      scroll.lock();
      trap.activate();
    } else {
      trap.deactivate();
      scroll.unlock();
      const target = hostReturnFocus?.() ?? opener;
      if (target?.isConnected) target.focus();
    }
  },
  { immediate: true },
);
</script>

<template>
  <Teleport :to="teleportTo">
    <Transition name="confirm-dialog" @after-leave="emit('after-leave')">
      <div v-if="props.open" ref="layer" class="confirm-dialog-layer" data-layer>
        <div class="confirm-dialog-scrim" aria-hidden="true" />
        <section
          ref="panel"
          class="confirm-dialog"
          role="alertdialog"
          aria-modal="true"
          :aria-labelledby="`${uid}-title`"
          :aria-describedby="`${uid}-message`"
          :data-tone="props.tone"
          tabindex="-1"
        >
          <div class="confirm-dialog-head">
            <Icon v-if="iconName" class="confirm-dialog-icon" :name="iconName" size="xl" filled />
            <h2 :id="`${uid}-title`" class="confirm-dialog-title">{{ props.title }}</h2>
          </div>
          <p :id="`${uid}-message`" class="confirm-dialog-message">{{ props.message }}</p>
          <InputText
            v-if="props.typeToConfirm"
            v-model="typed"
            class="confirm-dialog-type"
            :aria-label="t('common.confirm.typeToConfirm', { text: props.typeToConfirm })"
            :placeholder="props.typeToConfirm"
            mono
            fluid
            autocomplete="off"
            @keydown.enter="confirm"
          />
          <p v-if="props.typeToConfirm" class="confirm-dialog-hint" aria-hidden="true">
            {{ t("common.confirm.typeToConfirm", { text: props.typeToConfirm }) }}
          </p>
          <Checkbox v-if="props.dontAsk" v-model="skip" :label="t('common.confirm.dontAsk')" />
          <div class="confirm-dialog-actions">
            <Button
              ref="cancelButton"
              :label="props.cancelLabel ?? t('common.cancel')"
              severity="secondary"
              fill="outlined"
              size="s"
              @click="cancel"
            />
            <Button
              ref="confirmButton"
              :label="props.confirmLabel"
              :severity="props.tone === 'danger' ? 'danger' : 'primary'"
              size="s"
              :disabled="!unlocked"
              @click="confirm"
            />
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss" src="./ConfirmDialog.scss"></style>
