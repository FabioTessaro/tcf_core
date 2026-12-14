import type { IconName } from "@/icon-names";

export interface ToggleButtonProps {
  /** Pressed (v-model). */
  modelValue?: boolean;
  /** One label that names the mode ("Bold", "Show archived"); never "On / Off". */
  label: string;
  /**
   * Instead of aria-pressed, the label swaps when on, to the past tense
   * ("Follow" → "Following").
   */
  onLabel?: string;
  icon?: IconName;
  /** Only the icon; the label names it (aria-label and tooltip). */
  iconOnly?: boolean;
  /** Outlined (default): surface and line. Subtle: no line or fill until hovered or on (toolbars). */
  variant?: "outlined" | "subtle";
  /** Heights 28 · 36 · 44 (44 on phones). */
  size?: "s" | "m" | "l";
  disabled?: boolean;
}
