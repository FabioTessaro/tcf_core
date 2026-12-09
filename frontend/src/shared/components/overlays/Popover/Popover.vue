<script setup lang="ts">
// Popover (08.06): a non-modal panel anchored to its trigger, for richer
// content than a tooltip: an explanation with a link, a contact card, a few
// options. Click (or Enter) opens it and it stays; hover is for tooltips.
// One heading, short content, at most two actions (footer). 200–360 wide,
// 4 from the trigger, bottom-start by default, flipping and shifting to stay
// in view; no arrow. Shadow 1 and a 1 px border.
//
// Closes on a press outside, Escape (focus back to the trigger), or the
// trigger. Focus moves into it on open; Tab past its end closes it and moves
// on from the trigger, Shift+Tab before its start returns to the trigger.
// role dialog (non-modal); the trigger has aria-expanded and aria-controls.
// On phones it opens as a bottom sheet over a scrim, same content.
import { computed, getCurrentInstance, nextTick, ref, watch } from "vue";

import {
  provideLayer,
  tabbables,
  useDismiss,
  useFloating,
  useLayerTarget,
  usePhone,
  useScrollable,
  useTexts,
} from "@shared/composables";
import { tokenPx } from "@shared/utils";

import { BottomSheet } from "../BottomSheet";

import type { PopoverProps, PopoverTriggerProps } from "./Popover.types";

const props = withDefaults(defineProps<PopoverProps>(), {
  open: false,
  title: undefined,
  label: undefined,
  placement: "bottom-start",
  role: "dialog",
  initialFocus: undefined,
  anchor: undefined,
});
// Built-in texts of the shared components inside (FE-I18N-005).
useTexts(() => props.texts);

const emit = defineEmits<{
  "update:open": [open: boolean];
  /** Closed by Escape, a press outside, the trigger or Tab. */
  dismiss: [reason: "escape" | "outside" | "trigger" | "tab"];
}>();

defineSlots<{
  trigger?: (scope: { props: PopoverTriggerProps; open: boolean }) => unknown;
  default?: (scope: { close: () => void }) => unknown;
  footer?: (scope: { close: () => void }) => unknown;
}>();

const uid = `popover-${getCurrentInstance()?.uid ?? 0}`;
const phone = usePhone();
const teleportTo = useLayerTarget();

const triggerElement = ref<HTMLElement | null>(null);
const anchor = computed(() => props.anchor ?? triggerElement.value);
const panel = ref<HTMLElement>();
const body = ref<HTMLElement>();
const { scrollable } = useScrollable(body);
provideLayer(panel);

const shown = computed(() => props.open && !phone.value);

function setTrigger(value: unknown): void {
  const element =
    value instanceof HTMLElement
      ? value
      : ((value as { $el?: unknown } | null)?.$el as HTMLElement | undefined);
  triggerElement.value = element instanceof HTMLElement ? element : null;
}

function setOpen(open: boolean): void {
  if (open !== props.open) emit("update:open", open);
}

function close(reason: "escape" | "outside" | "trigger" | "tab" = "outside"): void {
  if (!props.open) return;
  emit("dismiss", reason);
  setOpen(false);
}

const triggerProps = computed<PopoverTriggerProps>(() => ({
  ref: setTrigger,
  "aria-haspopup": "dialog",
  "aria-expanded": props.open,
  "aria-controls": uid,
  onClick: () => (props.open ? close("trigger") : setOpen(true)),
}));

useFloating(anchor, panel, shown, {
  placement: () => props.placement,
  offset: () => tokenPx("--space-1", 4),
});

const dismiss = useDismiss(
  panel,
  (reason) => {
    close(reason);
    if (reason === "escape") anchor.value?.focus();
  },
  { trigger: anchor },
);

watch(
  shown,
  async (open) => {
    if (!open) {
      dismiss.deactivate();
      return;
    }
    await nextTick();
    dismiss.activate();
    const target =
      props.initialFocus?.() ??
      (panel.value
        ? tabbables(panel.value).find((element) => !element.hasAttribute("data-scroller"))
        : undefined) ??
      panel.value;
    target?.focus();
  },
  { immediate: true },
);

// Tab past the end: close and move on from the trigger; Shift+Tab before the
// start: back to the trigger.
function onKeydown(event: KeyboardEvent): void {
  if (event.key !== "Tab" || !panel.value) return;
  const all = tabbables(panel.value);
  const first = all[0];
  const last = all.at(-1);
  const active = document.activeElement;
  if (event.shiftKey && (active === first || active === panel.value || !first)) {
    event.preventDefault();
    close("tab");
    anchor.value?.focus();
  } else if (!event.shiftKey && (active === last || !last)) {
    event.preventDefault();
    close("tab");
    const order = tabbables(document.body);
    const from = anchor.value ? order.indexOf(anchor.value) : -1;
    (order[from + 1] ?? anchor.value)?.focus();
  }
}

const name = computed(() => props.title ?? props.label ?? "");
</script>

<template>
  <slot name="trigger" :props="triggerProps" :open="props.open" />
  <Teleport :to="teleportTo">
    <Transition name="popover">
      <section
        v-if="shown"
        :id="uid"
        ref="panel"
        class="popover"
        :role="props.role"
        :aria-labelledby="props.title ? `${uid}-title` : undefined"
        :aria-label="props.title ? undefined : props.label"
        tabindex="-1"
        @keydown="onKeydown"
      >
        <h2 v-if="props.title" :id="`${uid}-title`" class="popover-title">{{ props.title }}</h2>
        <div ref="body" class="popover-body" :tabindex="scrollable ? 0 : undefined" data-scroller>
          <slot :close="() => close('trigger')" />
        </div>
        <footer v-if="$slots.footer" class="popover-footer">
          <slot name="footer" :close="() => close('trigger')" />
        </footer>
      </section>
    </Transition>
  </Teleport>
  <BottomSheet
    v-if="phone"
    :open="props.open"
    :title="name"
    @update:open="(open: boolean) => !open && close('outside')"
  >
    <div :id="uid" class="popover-sheet-body">
      <slot :close="() => close('trigger')" />
    </div>
    <template v-if="$slots.footer" #footer>
      <slot name="footer" :close="() => close('trigger')" />
    </template>
  </BottomSheet>
</template>

<style scoped lang="scss" src="./Popover.scss"></style>
