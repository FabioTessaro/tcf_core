// What a key shows and how it is read (03.10), per platform: Ctrl, Alt,
// Shift elsewhere; ⌘ ⌥ ⇧ on macOS. Screen readers hear full names.
import type { Platform } from "@shared/composables";

import type { KeyName } from "./KeyboardKey.types";

type Translate = (key: string) => string;

const named = new Set([
  "control",
  "alt",
  "shift",
  "escape",
  "enter",
  "tab",
  "space",
  "backspace",
  "delete",
  "up",
  "down",
  "left",
  "right",
]);

/** The shown label and the spoken name of KEY on PLATFORM. */
export function keyLabel(
  key: KeyName,
  platform: Platform,
  t: Translate,
): { short: string; name: string } {
  const mac = platform === "mac";
  const id = key === "mod" ? (mac ? "command" : "control") : key;
  if (mac && id === "alt")
    return { short: t("common.keys.short.option"), name: t("common.keys.name.option") };
  if (mac && id === "shift")
    return { short: t("common.keys.short.macShift"), name: t("common.keys.name.shift") };
  if (id === "command")
    return { short: t("common.keys.short.command"), name: t("common.keys.name.command") };
  if (named.has(id))
    return { short: t(`common.keys.short.${id}`), name: t(`common.keys.name.${id}`) };
  const character = key.length === 1 ? key.toLocaleUpperCase() : key;
  return { short: character, name: character };
}
