<script setup lang="ts">
// Dialog (08.04): a window for one focused task that needs the page out of
// the way: create, edit, pick. Header (title, ×), a body that scrolls, a
// footer with tertiary actions on the left and the actions on the right,
// primary last. Five widths; centred, at most 32 from the top, at most the
// viewport less 64 tall; rules appear once the body scrolls.
//
// Modal (default): a scrim, role dialog with aria-modal, labelled by the
// title, focus on the first field or the primary, trapped, and back to the
// trigger (or a chosen target) on close; the page does not scroll. × and
// Escape close it, the scrim too when there are no unsaved changes. With
// unsaved changes (dirty) dismissing shows a warning in the footer instead
// of a second dialog: keep editing, or discard.
//
// Options: draggable (by the header; arrows move it, Home puts it back; it
// never leaves the viewport), maximizable (a pressed header button), full
// screen, a position, non-modal (no scrim, no trap; F6 moves between the
// page and the dialog), the whole dialog scrolling with the page. On phones
// every dialog is modal and full screen: × on the left, the title, the
// primary as a text button on the right of a 44 app bar.
//
// Opened from code through DialogHost (useDialog): the same component.
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { Button } from "@shared/components/primitives";
import {
  provideLayer,
  useBackClose,
  useDialogReturnFocus,
  useFocusTrap,
  useLayerTarget,
  usePhone,
  useScrollable,
  useScrollLock,
} from "@shared/composables";
import { tokenPx } from "@shared/utils";

import { Message } from "@shared/components/feedback";

import type { DialogProps } from "./Dialog.types";

const props = withDefaults(defineProps<DialogProps>(), {
  subtitle: undefined,
  size: "m",
  position: "center",
  draggable: false,
  maximizable: false,
  fullScreen: false,
  modal: true,
  scroll: "body",
  closable: true,
  dirty: false,
  primaryLabel: undefined,
  primarySeverity: "primary",
  primaryDisabled: false,
  primaryLoading: false,
  cancelLabel: undefined,
  initialFocus: undefined,
});

const emit = defineEmits<{
  "update:open": [open: boolean];
  /** The primary action. */
  primary: [];
  /** The leave transition ended. */
  "after-leave": [];
}>();

const { t } = useI18n();
const uid = `dialog-${getCurrentInstance()?.uid ?? 0}`;
const phone = usePhone();
const teleportTo = useLayerTarget();
const hostReturnFocus = useDialogReturnFocus();

const layer = ref<HTMLElement>();
const panel = ref<HTMLElement>();
const body = ref<HTMLElement>();
const header = ref<HTMLElement>();
const { scrollable } = useScrollable(body);
const primaryButton = ref<{ $el: HTMLElement }>();
const keepButton = ref<{ $el: HTMLElement }>();
provideLayer(layer);

// On phones: always modal and full screen, never dragged or maximised.
const modal = computed(() => props.modal || phone.value);
const fullScreen = computed(() => props.fullScreen || phone.value);
const draggable = computed(() => props.draggable && !fullScreen.value);
const maximizable = computed(() => props.maximizable && !fullScreen.value);

// --- Open and close -----------------------------------------------------------------

const confirming = ref(false);
const maximised = ref(false);
let opener: HTMLElement | null = null;

const trap = useFocusTrap(panel, {
  onEscape: () => requestClose(),
  initialFocus: () =>
    props.initialFocus?.() ?? firstField() ?? primaryButton.value?.$el ?? undefined,
  returnFocus: false,
});
const scroll = useScrollLock();
// Phones: the back gesture closes the dialog (asking first when dirty).
useBackClose(
  computed(() => props.open),
  () => requestClose(),
);

function firstField(): HTMLElement | undefined {
  return (
    body.value?.querySelector<HTMLElement>(
      "[autofocus], [data-autofocus], input:not([type='hidden']), select, textarea",
    ) ?? undefined
  );
}

/** ×, Escape, the scrim: asks first when there are unsaved changes. */
function requestClose(source: "button" | "scrim" = "button"): void {
  if (props.dirty) {
    if (source === "scrim") return;
    confirming.value = true;
    void nextTick(() => keepButton.value?.$el.focus());
    return;
  }
  emit("update:open", false);
}

function discard(): void {
  confirming.value = false;
  emit("update:open", false);
}

function keepEditing(): void {
  confirming.value = false;
  void nextTick(() => (firstField() ?? panel.value)?.focus());
}

onBeforeUnmount(() => document.removeEventListener("keydown", onF6));

// Non-modal: F6 moves between the page and the dialog.
function onF6(event: KeyboardEvent): void {
  if (event.key !== "F6" || !panel.value) return;
  event.preventDefault();
  if (panel.value.contains(document.activeElement)) opener?.focus();
  else (firstField() ?? panel.value).focus();
}

// --- Rules once the body scrolls --------------------------------------------------------

const scrolledTop = ref(false);
const moreBelow = ref(false);
function measureScroll(): void {
  const element = body.value;
  if (!element) return;
  scrolledTop.value = element.scrollTop > 0;
  moreBelow.value = element.scrollTop + element.clientHeight < element.scrollHeight - 1;
}

// --- Drag: by the header, never off screen ------------------------------------------------

const offset = ref({ x: 0, y: 0 });
const dragging = ref(false);
let start = { x: 0, y: 0, ox: 0, oy: 0 };
let base: DOMRect | undefined;

function clamp(x: number, y: number): { x: number; y: number } {
  if (!base) return { x, y };
  const width = window.innerWidth;
  const height = window.innerHeight;
  return {
    x: Math.min(Math.max(x, -base.left), width - base.right),
    y: Math.min(Math.max(y, -base.top), height - base.bottom),
  };
}

function measureBase(): void {
  const rect = panel.value?.getBoundingClientRect();
  if (!rect) return;
  // The rectangle without the current offset.
  base = new DOMRect(
    rect.left - offset.value.x,
    rect.top - offset.value.y,
    rect.width,
    rect.height,
  );
}

function onHeaderDown(event: PointerEvent): void {
  if (!draggable.value || maximised.value || event.button !== 0) return;
  if ((event.target as Element).closest("button")) return;
  measureBase();
  dragging.value = true;
  start = { x: event.clientX, y: event.clientY, ox: offset.value.x, oy: offset.value.y };
  header.value?.setPointerCapture?.(event.pointerId);
}

function onHeaderMove(event: PointerEvent): void {
  if (!dragging.value) return;
  offset.value = clamp(start.ox + event.clientX - start.x, start.oy + event.clientY - start.y);
}

function onHeaderUp(): void {
  dragging.value = false;
}

function onHeaderKey(event: KeyboardEvent): void {
  if (!draggable.value || maximised.value || event.target !== header.value) return;
  const step = tokenPx("--space-4", 16);
  const moves: Record<string, [number, number]> = {
    ArrowLeft: [-step, 0],
    ArrowRight: [step, 0],
    ArrowUp: [0, -step],
    ArrowDown: [0, step],
  };
  if (event.key === "Home") {
    event.preventDefault();
    offset.value = { x: 0, y: 0 };
    return;
  }
  const move = moves[event.key];
  if (!move) return;
  event.preventDefault();
  measureBase();
  offset.value = clamp(offset.value.x + move[0], offset.value.y + move[1]);
}

function toggleMaximise(): void {
  maximised.value = !maximised.value;
  offset.value = { x: 0, y: 0 };
}

const panelStyle = computed(() =>
  offset.value.x || offset.value.y
    ? { translate: `${offset.value.x}px ${offset.value.y}px` }
    : undefined,
);

// On phones the primary is in the app bar and × cancels: no footer actions.
const hasFooter = computed(
  () => (!phone.value && Boolean(props.primaryLabel || props.cancelLabel)) || confirming.value,
);
// Last: it uses the state above (immediate).
watch(
  () => props.open,
  async (open) => {
    if (open) {
      opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      confirming.value = false;
      maximised.value = false;
      offset.value = { x: 0, y: 0 };
      await nextTick();
      if (modal.value) {
        scroll.lock();
        trap.activate();
      } else {
        (props.initialFocus?.() ?? firstField() ?? panel.value)?.focus();
        document.addEventListener("keydown", onF6);
      }
      measureScroll();
    } else {
      trap.deactivate();
      scroll.unlock();
      document.removeEventListener("keydown", onF6);
      const target = hostReturnFocus?.() ?? opener;
      if (target?.isConnected) target.focus();
    }
  },
  { immediate: true },
);
</script>

<template>
  <Teleport :to="teleportTo">
    <Transition name="dialog" @after-leave="emit('after-leave')">
      <div
        v-if="props.open"
        ref="layer"
        class="dialog-layer"
        data-layer
        :data-modal="modal || undefined"
        :data-position="fullScreen ? undefined : props.position"
        :data-scroll="props.scroll"
        :data-full-screen="fullScreen || undefined"
      >
        <div v-if="modal" class="dialog-scrim" aria-hidden="true" @click="requestClose('scrim')" />
        <section
          ref="panel"
          class="dialog"
          role="dialog"
          :aria-modal="modal ? 'true' : undefined"
          :aria-labelledby="`${uid}-title`"
          :data-size="props.size"
          :data-maximised="maximised || undefined"
          :data-dragging="dragging || undefined"
          :style="panelStyle"
          tabindex="-1"
        >
          <header
            ref="header"
            class="dialog-header"
            :data-draggable="(draggable && !maximised) || undefined"
            :data-rule="scrolledTop || undefined"
            :tabindex="draggable && !maximised ? 0 : undefined"
            :aria-roledescription="draggable && !maximised ? t('common.dialog.move') : undefined"
            :aria-describedby="draggable && !maximised ? `${uid}-move` : undefined"
            @pointerdown="onHeaderDown"
            @pointermove="onHeaderMove"
            @pointerup="onHeaderUp"
            @pointercancel="onHeaderUp"
            @keydown="onHeaderKey"
          >
            <Button
              v-if="fullScreen && props.closable"
              class="dialog-close-start"
              :label="t('common.close')"
              icon="close"
              icon-only
              fill="text"
              data-dismiss
              @click="requestClose()"
            />
            <div class="dialog-heading">
              <h2 :id="`${uid}-title`" class="dialog-title">{{ props.title }}</h2>
              <p v-if="props.subtitle" class="dialog-subtitle">{{ props.subtitle }}</p>
            </div>
            <span v-if="draggable" :id="`${uid}-move`" hidden>{{
              t("common.dialog.moveHint")
            }}</span>
            <Button
              v-if="phone && props.primaryLabel"
              :label="props.primaryLabel"
              :severity="props.primarySeverity"
              fill="text"
              :disabled="props.primaryDisabled"
              :loading="props.primaryLoading"
              @click="emit('primary')"
            />
            <Button
              v-if="maximizable"
              :label="maximised ? t('common.dialog.restore') : t('common.dialog.maximise')"
              :icon="maximised ? 'close_fullscreen' : 'open_in_full'"
              icon-only
              fill="text"
              size="s"
              :severity="maximised ? 'primary' : 'secondary'"
              :aria-pressed="maximised"
              @click="toggleMaximise"
            />
            <Button
              v-if="!fullScreen && props.closable"
              :label="t('common.close')"
              icon="close"
              icon-only
              fill="text"
              size="s"
              data-dismiss
              @click="requestClose()"
            />
          </header>
          <div
            ref="body"
            class="dialog-body"
            :tabindex="scrollable ? 0 : undefined"
            data-scroller
            @scroll.passive="measureScroll"
          >
            <slot />
          </div>
          <footer
            v-if="hasFooter || $slots.footer || $slots['footer-start']"
            class="dialog-footer"
            :data-rule="moreBelow || undefined"
          >
            <Message
              v-if="confirming"
              class="dialog-discard"
              severity="warning"
              variant="outlined"
              :title="t('common.dialog.discard.title')"
              :text="t('common.dialog.discard.message')"
            >
              <template #actions>
                <Button
                  ref="keepButton"
                  :label="t('common.dialog.discard.keep')"
                  size="s"
                  @click="keepEditing"
                />
                <Button
                  :label="t('common.dialog.discard.confirm')"
                  severity="danger"
                  fill="solid"
                  size="s"
                  @click="discard"
                />
              </template>
            </Message>
            <template v-else>
              <div v-if="$slots['footer-start']" class="dialog-footer-start">
                <slot name="footer-start" />
              </div>
              <div class="dialog-actions">
                <slot name="footer">
                  <Button
                    v-if="props.cancelLabel && !phone"
                    :label="props.cancelLabel"
                    @click="requestClose()"
                  />
                  <Button
                    v-if="props.primaryLabel && !phone"
                    ref="primaryButton"
                    :label="props.primaryLabel"
                    :severity="props.primarySeverity"
                    fill="solid"
                    :disabled="props.primaryDisabled"
                    :loading="props.primaryLoading"
                    @click="emit('primary')"
                  />
                </slot>
              </div>
            </template>
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss" src="./Dialog.scss"></style>
