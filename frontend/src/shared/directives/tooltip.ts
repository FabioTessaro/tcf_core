// v-tooltip (08.07): a short plain-text label for a control, on hover after
// --delay-tooltip, at once on keyboard focus, and for --delay-tooltip-hold
// after a long-press (--delay-tooltip-touch) on touch. Moving to the next
// target while one is open shows it at once; leaving hides it after
// --delay-tooltip-hide; Escape hides it.
//
// The directive keeps the timing and the accessibility; the bubble itself is
// drawn by the one TooltipHost of the app (overlays), which reads
// tooltipState. The text is also kept in a hidden element with role tooltip
// that the target references with aria-describedby, so screen readers read it
// whether or not the bubble is on screen; an icon button already named by the
// same text (aria-label) is not described twice.
//
// Value: the text, or { text, shortcut, placement }. Empty text: no tooltip.
import { shallowReactive, type Directive } from "vue";

import { tokenMs } from "@shared/utils";

export type TooltipPlacement = "top" | "bottom" | "left" | "right";

export interface TooltipOptions {
  text: string;
  /** Keys of the control's shortcut, shown as key chips (not on touch). */
  shortcut?: readonly string[];
  /** Preferred side (default top); it flips to stay in view. */
  placement?: TooltipPlacement;
}

export type TooltipValue = string | TooltipOptions | null | undefined;

/** What the host draws: the target and its options, or nothing. */
export const tooltipState = shallowReactive<{
  target: HTMLElement | null;
  options: TooltipOptions | null;
  /** Shown by a long-press: the host hides the shortcut. */
  touch: boolean;
}>({ target: null, options: null, touch: false });

interface Entry {
  options: TooltipOptions | null;
  description: HTMLElement;
  cleanup: () => void;
}

const entries = new WeakMap<HTMLElement, Entry>();
let counter = 0;
let showTimer: ReturnType<typeof setTimeout> | undefined;
let hideTimer: ReturnType<typeof setTimeout> | undefined;
// When the last tooltip hid: within the show delay the next shows at once.
let lastHidden = Number.NEGATIVE_INFINITY;

const ms = (name: string): number => tokenMs(name);

function normalise(value: TooltipValue): TooltipOptions | null {
  if (!value) return null;
  const options = typeof value === "string" ? { text: value } : value;
  return options.text ? options : null;
}

function clearTimers(): void {
  clearTimeout(showTimer);
  clearTimeout(hideTimer);
  showTimer = hideTimer = undefined;
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape" && tooltipState.target) hide();
}

function show(target: HTMLElement, touch = false): void {
  const entry = entries.get(target);
  clearTimers();
  if (!entry?.options) return;
  if (!tooltipState.target) document.addEventListener("keydown", onKeydown, true);
  Object.assign(tooltipState, { target, options: entry.options, touch });
}

function hide(): void {
  clearTimers();
  if (!tooltipState.target) return;
  document.removeEventListener("keydown", onKeydown, true);
  Object.assign(tooltipState, { target: null, options: null, touch: false });
  lastHidden = performance.now();
}

function schedule(target: HTMLElement): void {
  const open = tooltipState.target !== null;
  if (open || performance.now() - lastHidden < ms("--delay-tooltip")) {
    show(target);
    return;
  }
  clearTimers();
  showTimer = setTimeout(() => show(target), ms("--delay-tooltip"));
}

function scheduleHide(target: HTMLElement): void {
  clearTimeout(showTimer);
  if (tooltipState.target !== target) return;
  clearTimeout(hideTimer);
  hideTimer = setTimeout(hide, ms("--delay-tooltip-hide"));
}

// The accessible description, unless the text already names the target.
function describe(target: HTMLElement, entry: Entry): void {
  const { description, options } = entry;
  description.textContent = options?.text ?? "";
  const ids = (target.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
  const without = ids.filter((id) => id !== description.id);
  const names = target.getAttribute("aria-label") === options?.text;
  const next = options && !names ? [...without, description.id] : without;
  if (next.length) target.setAttribute("aria-describedby", next.join(" "));
  else target.removeAttribute("aria-describedby");
}

function bind(target: HTMLElement, entry: Entry): () => void {
  let pressTimer: ReturnType<typeof setTimeout> | undefined;
  const onEnter = (event: PointerEvent) => {
    if (event.pointerType !== "touch") schedule(target);
  };
  const onLeave = (event: PointerEvent) => {
    if (event.pointerType !== "touch") scheduleHide(target);
  };
  const onFocus = () => {
    if (target.matches(":focus-visible")) show(target);
  };
  const onBlur = () => {
    if (tooltipState.target === target) hide();
  };
  const cancelPress = () => clearTimeout(pressTimer);
  const onDown = (event: PointerEvent) => {
    if (event.pointerType === "touch") {
      cancelPress();
      pressTimer = setTimeout(() => {
        show(target, true);
        hideTimer = setTimeout(hide, ms("--delay-tooltip-hold"));
      }, ms("--delay-tooltip-touch"));
    } else if (tooltipState.target === target) hide();
  };
  target.addEventListener("pointerenter", onEnter);
  target.addEventListener("pointerleave", onLeave);
  target.addEventListener("focusin", onFocus);
  target.addEventListener("focusout", onBlur);
  target.addEventListener("pointerdown", onDown);
  target.addEventListener("pointerup", cancelPress);
  target.addEventListener("pointercancel", cancelPress);
  return () => {
    cancelPress();
    target.removeEventListener("pointerenter", onEnter);
    target.removeEventListener("pointerleave", onLeave);
    target.removeEventListener("focusin", onFocus);
    target.removeEventListener("focusout", onBlur);
    target.removeEventListener("pointerdown", onDown);
    target.removeEventListener("pointerup", cancelPress);
    target.removeEventListener("pointercancel", cancelPress);
    entry.description.remove();
  };
}

export const vTooltip: Directive<HTMLElement, TooltipValue> = {
  mounted(target, binding) {
    const description = document.createElement("span");
    counter += 1;
    description.id = `tooltip-${counter}`;
    description.setAttribute("role", "tooltip");
    description.hidden = true;
    // In the target's layer: outside a modal layer everything is inert.
    (target.closest("[data-layer]") ?? document.body).append(description);
    const entry: Entry = { options: normalise(binding.value), description, cleanup: () => {} };
    entry.cleanup = bind(target, entry);
    entries.set(target, entry);
    describe(target, entry);
  },
  updated(target, binding) {
    const entry = entries.get(target);
    if (!entry) return;
    entry.options = normalise(binding.value);
    describe(target, entry);
    if (tooltipState.target === target) {
      if (entry.options) tooltipState.options = entry.options;
      else hide();
    }
  },
  beforeUnmount(target) {
    if (tooltipState.target === target) hide();
    entries.get(target)?.cleanup();
    entries.delete(target);
  },
};

/** Hide any tooltip and forget timing (tests). */
export function resetTooltip(): void {
  hide();
  lastHidden = Number.NEGATIVE_INFINITY;
}
