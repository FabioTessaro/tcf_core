import type { TextOverrides } from "@shared/i18n";

/**
 * Named keys (03.10). "mod" is the platform's command key: Ctrl on Windows
 * and Linux, ⌘ on macOS. Any other string is a character key ("K", "/").
 */
export type NamedKey =
  | "mod"
  | "control"
  | "alt"
  | "shift"
  | "escape"
  | "enter"
  | "tab"
  | "space"
  | "backspace"
  | "delete"
  | "up"
  | "down"
  | "left"
  | "right";

export type KeyName = NamedKey | (string & {});

/** Key heights: S 18 in menus and tooltips, M 22 in help and text. */
export type KeyboardKeySize = "s" | "m";

export interface KeyboardKeyProps {
  /** One key, or a combination in order ("mod", "shift", "K"). */
  keys: KeyName | readonly KeyName[];
  size?: KeyboardKeySize;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "keys…": "…" }. */
  texts?: TextOverrides<"keys">;
}
