// Keyboard shortcuts (03.08): one registry for the whole portal, so the keys
// shown in tooltips, menus and the hotkeys help are the keys that work.
// Components and pages register theirs while mounted; one listener on the
// window runs them.
//
// Keys are named as KeyboardKey names them: "mod" (Ctrl, or ⌘ on macOS),
// "shift", "alt", named keys ("escape", "enter", "up", …) and characters
// ("s", "/", "?"). A combination is a list ["mod", "s"]; a sequence ("G then
// P") is a list of combinations [["g"], ["p"]], typed within a second.
//
// Shortcuts do not run while typing in a field, unless they use mod or alt.
// Single-key shortcuts can be turned off (WCAG 2.1.4): hotkeySettings.
import { computed, onBeforeUnmount, onMounted, reactive, shallowReactive } from "vue";

import { detectPlatform } from "./usePlatform";

export type HotkeyCombo = readonly string[];

export interface Hotkey {
  /** Unique; registering the same id again replaces it. */
  id: string;
  keys: HotkeyCombo | readonly HotkeyCombo[];
  /** What it does, as in the help ("Save"). */
  label: string;
  /** The help's group heading ("Editing"). */
  group: string;
  /** The current page's group: listed first. */
  context?: boolean;
  /** Runs on the shortcut; without it the shortcut is only listed (handled elsewhere). */
  run?: (event: KeyboardEvent) => void;
}

/** User settings: single-key shortcuts on or off. */
export const hotkeySettings = reactive({ singleKey: true });

const registry = shallowReactive(new Map<string, Hotkey>());

const named = new Map([
  ["escape", "escape"],
  ["enter", "enter"],
  ["tab", "tab"],
  ["space", " "],
  ["backspace", "backspace"],
  ["delete", "delete"],
  ["up", "arrowup"],
  ["down", "arrowdown"],
  ["left", "arrowleft"],
  ["right", "arrowright"],
]);

const modifiers = new Set(["mod", "control", "alt", "shift"]);

/** The combinations of a hotkey, in order (one for a plain shortcut). */
export function hotkeySequence(keys: Hotkey["keys"]): HotkeyCombo[] {
  return (Array.isArray(keys[0]) ? keys : [keys]) as HotkeyCombo[];
}

function matches(combo: HotkeyCombo, event: KeyboardEvent): boolean {
  const mac = detectPlatform() === "mac";
  const wants = new Set(combo.map((key) => key.toLowerCase()));
  const key = combo.find((name) => !modifiers.has(name.toLowerCase()))?.toLowerCase();
  if (!key) return false;
  const pressed = event.key.toLowerCase();
  if ((named.get(key) ?? key) !== pressed) return false;
  const ctrl = wants.has("control") || (!mac && wants.has("mod"));
  const meta = mac && wants.has("mod");
  if (event.ctrlKey !== ctrl || event.metaKey !== meta) return false;
  if (wants.has("alt") !== event.altKey) return false;
  // Shift counts for letters and named keys; symbols ("?") already include it.
  if (/^[a-z]$/.test(key) || named.has(key)) return wants.has("shift") === event.shiftKey;
  return true;
}

const isSingleKey = (combo: HotkeyCombo) =>
  !combo.some((key) => ["mod", "control", "alt"].includes(key.toLowerCase()));

function editable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLInputElement &&
      !["checkbox", "radio", "button", "submit", "reset", "range", "color", "file"].includes(
        target.type,
      ))
  );
}

let pending: { hotkey: Hotkey; step: number; at: number }[] = [];

function onKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented || event.isComposing) return;
  if (["Shift", "Control", "Alt", "Meta"].includes(event.key)) return;
  const typing = editable(event.target);
  const now = Date.now();
  const candidates = [...registry.values()].filter((hotkey) => hotkey.run);
  // Sequences in progress first.
  const next: typeof pending = [];
  for (const entry of pending) {
    if (now - entry.at > 1000) continue;
    const combo = hotkeySequence(entry.hotkey.keys)[entry.step];
    if (combo && matches(combo, event)) {
      if (entry.step + 1 === hotkeySequence(entry.hotkey.keys).length) {
        event.preventDefault();
        entry.hotkey.run?.(event);
        pending = [];
        return;
      }
      next.push({ ...entry, step: entry.step + 1, at: now });
    }
  }
  for (const hotkey of candidates) {
    const sequence = hotkeySequence(hotkey.keys);
    const first = sequence[0];
    if (!first || !matches(first, event)) continue;
    if (isSingleKey(first) && (typing || !hotkeySettings.singleKey)) continue;
    if (sequence.length === 1) {
      event.preventDefault();
      hotkey.run?.(event);
      pending = [];
      return;
    }
    next.push({ hotkey, step: 1, at: now });
  }
  pending = next;
}

function listen(): void {
  if (registry.size === 1) window.addEventListener("keydown", onKeydown);
}

function unlisten(): void {
  if (registry.size === 0) window.removeEventListener("keydown", onKeydown);
}

/** Register HOTKEY; returns the function that removes it. */
export function registerHotkey(hotkey: Hotkey): () => void {
  const had = registry.has(hotkey.id);
  registry.set(hotkey.id, hotkey);
  if (!had) listen();
  return () => {
    if (registry.get(hotkey.id) !== hotkey) return;
    registry.delete(hotkey.id);
    unlisten();
  };
}

/** Register HOTKEYS while the calling component is mounted. */
export function useHotkeys(hotkeys: Hotkey[]): void {
  let removers: (() => void)[] = [];
  onMounted(() => {
    removers = hotkeys.map(registerHotkey);
  });
  onBeforeUnmount(() => {
    for (const remove of removers) remove();
    removers = [];
  });
}

/** Every registered shortcut by group: the page's groups first. */
export function useHotkeyList() {
  return computed(() => {
    const groups = new Map<string, { name: string; context: boolean; hotkeys: Hotkey[] }>();
    for (const hotkey of registry.values()) {
      const group = groups.get(hotkey.group) ?? {
        name: hotkey.group,
        context: false,
        hotkeys: [],
      };
      group.context ||= Boolean(hotkey.context);
      group.hotkeys.push(hotkey);
      groups.set(hotkey.group, group);
    }
    return [...groups.values()].sort((a, b) => Number(b.context) - Number(a.context));
  });
}

/** Forget every shortcut (tests). */
export function resetHotkeys(): void {
  registry.clear();
  pending = [];
  hotkeySettings.singleKey = true;
  window.removeEventListener("keydown", onKeydown);
}
