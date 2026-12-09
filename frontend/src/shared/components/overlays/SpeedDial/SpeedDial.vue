<script setup lang="ts">
// Speed dial (04.02): one trigger that fans out three to six related actions
// in a straight line, away from the nearest edge. The trigger is a square
// solid accent icon button (44; 56 on phones) and counts as the view's one
// solid button; actions are icon buttons (36; 44 on phones), 8 apart, named
// by tooltips on desktop and by visible labels on phones.
//
// Opens on click (hover after 200 ms in desktop toolbars); closes on the
// trigger (×), choosing an action (focus back to the trigger), Escape, a
// press outside, or the scrim on phones. Phones: hides while scrolling down
// and returns on scrolling up (closing if open); hides while the keyboard is
// open. Disabled actions stay visible with their reason. Trigger:
// aria-haspopup menu, aria-expanded, aria-controls; actions: role menu with
// menuitems; focus moves to the first, arrows move along the line, Tab
// leaves and closes. Items follow the trigger out one after another,
// closest first (30 ms apart); closing is quicker and together.
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, ref, watch } from "vue";

import { Button } from "@shared/components/primitives";
import {
  useDismiss,
  useHideOnScroll,
  useKeyboardOpen,
  usePhone,
  useTexts,
} from "@shared/composables";
import { tokenMs } from "@shared/utils";

import type { SpeedDialDirection, SpeedDialItem, SpeedDialProps } from "./SpeedDial.types";

const props = withDefaults(defineProps<SpeedDialProps>(), {
  icon: "add",
  direction: "auto",
  open: undefined,
  floating: false,
  hoverOpen: false,
});
// Built-in texts of the shared components inside (FE-I18N-005).
useTexts(() => props.texts);

const emit = defineEmits<{
  "update:open": [open: boolean];
  select: [item: SpeedDialItem];
}>();

const uid = `speed-dial-${getCurrentInstance()?.uid ?? 0}`;
const phone = usePhone();
const keyboard = useKeyboardOpen();
const scrolledAway = useHideOnScroll();

const root = ref<HTMLElement>();
const menu = ref<HTMLElement>();
const trigger = ref<{ $el: HTMLElement }>();
const triggerElement = computed(() => trigger.value?.$el);

// Controlled (v-model:open) or on its own.
const own = ref(false);
const isOpen = computed(() => props.open ?? own.value);
function setOpen(open: boolean): void {
  own.value = open;
  emit("update:open", open);
}

// Phones: hidden while scrolling down (and closed) or typing.
const hidden = computed(() => phone.value && (scrolledAway.value || keyboard.value));
watch(hidden, (value) => value && isOpen.value && setOpen(false));

// The direction: given, or away from the nearest edge (up on phones).
const resolved = ref<Exclude<SpeedDialDirection, "auto">>("up");
function resolve(): void {
  if (props.direction !== "auto") {
    resolved.value = props.direction;
    return;
  }
  const rect = root.value?.getBoundingClientRect();
  if (!rect || phone.value) {
    resolved.value = "up";
    return;
  }
  const below = window.innerHeight - rect.bottom;
  resolved.value = rect.top > below ? "up" : "down";
}

// Escape (focus back to the trigger) and a press outside.
const dismiss = useDismiss(
  menu,
  (reason) => {
    setOpen(false);
    if (reason === "escape") triggerElement.value?.focus();
  },
  { trigger: triggerElement },
);
watch(
  isOpen,
  async (open) => {
    if (!open) {
      dismiss.deactivate();
      return;
    }
    resolve();
    await nextTick();
    dismiss.activate();
    focusItem(0);
  },
  { flush: "post" },
);

function itemElements(): HTMLElement[] {
  return [...(menu.value?.querySelectorAll<HTMLElement>("[role='menuitem']") ?? [])];
}

const active = ref(0);
function focusItem(index: number): void {
  const all = itemElements();
  if (!all.length) return;
  active.value = (index + all.length) % all.length;
  all[active.value]?.focus();
}

function toggle(): void {
  setOpen(!isOpen.value);
}

function choose(item: SpeedDialItem): void {
  if (item.disabled) return;
  emit("select", item);
  setOpen(false);
  triggerElement.value?.focus();
}

function onMenuKey(event: KeyboardEvent): void {
  const forward = { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" }[
    resolved.value
  ];
  const backward = { up: "ArrowDown", down: "ArrowUp", left: "ArrowRight", right: "ArrowLeft" }[
    resolved.value
  ];
  if (event.key === forward) {
    event.preventDefault();
    focusItem(active.value + 1);
  } else if (event.key === backward) {
    event.preventDefault();
    focusItem(active.value - 1);
  } else if (event.key === "Home") {
    event.preventDefault();
    focusItem(0);
  } else if (event.key === "End") {
    event.preventDefault();
    focusItem(-1);
  } else if (event.key === "Tab") {
    setOpen(false);
  }
}

// Hover-to-open in desktop toolbars.
let hoverTimer: ReturnType<typeof setTimeout> | undefined;
function onEnter(event: PointerEvent): void {
  if (!props.hoverOpen || phone.value || event.pointerType !== "mouse" || isOpen.value) return;
  hoverTimer = setTimeout(() => setOpen(true), tokenMs("--delay-speed-dial-hover", 200));
}
function onLeave(): void {
  clearTimeout(hoverTimer);
}
onBeforeUnmount(() => clearTimeout(hoverTimer));
</script>

<template>
  <div
    ref="root"
    class="speed-dial"
    :data-direction="resolved"
    :data-open="isOpen || undefined"
    :data-floating="props.floating || undefined"
    :data-hidden="hidden || undefined"
    @pointerenter="onEnter"
    @pointerleave="onLeave"
  >
    <Transition name="speed-dial-scrim">
      <div
        v-if="isOpen && phone"
        class="speed-dial-scrim"
        aria-hidden="true"
        @click="setOpen(false)"
      />
    </Transition>
    <Transition name="speed-dial-items">
      <ul
        v-show="isOpen"
        :id="uid"
        ref="menu"
        class="speed-dial-items"
        role="menu"
        :aria-label="props.label"
        @keydown="onMenuKey"
      >
        <li
          v-for="(item, index) in props.items"
          :key="item.key"
          class="speed-dial-item"
          role="none"
          :style="{ '--speed-dial-index': index }"
        >
          <span v-if="phone" class="speed-dial-label" :data-disabled="item.disabled || undefined">
            {{ item.label }}
            <span v-if="item.disabled && item.disabledReason" class="speed-dial-reason">{{
              item.disabledReason
            }}</span>
          </span>
          <Button
            role="menuitem"
            :label="item.label"
            :icon="item.icon"
            icon-only
            :size="phone ? 'l' : 'm'"
            :disabled="item.disabled"
            :disabled-reason="item.disabled ? (item.disabledReason ?? item.label) : undefined"
            :tooltip="phone ? '' : undefined"
            :tabindex="index === active ? 0 : -1"
            @click="choose(item)"
          />
        </li>
      </ul>
    </Transition>
    <Button
      ref="trigger"
      class="speed-dial-trigger"
      :label="props.label"
      :icon="props.icon"
      icon-only
      severity="primary"
      fill="solid"
      size="l"
      aria-haspopup="menu"
      :aria-expanded="isOpen"
      :aria-controls="uid"
      @click="toggle"
    />
  </div>
</template>

<style scoped lang="scss" src="./SpeedDial.scss"></style>
