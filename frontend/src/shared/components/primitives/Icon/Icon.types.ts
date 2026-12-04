import type { IconName } from "@/icon-names";

/** Icon boxes (01.09): 14 in tags, 16 dense, 18, 20 default, 24 navigation, 32 tiles, 48 empty states. */
export type IconSize = "xs" | "s" | "m" | "l" | "xl" | "2xl" | "3xl";

export interface IconProps {
  /** A name from the icon union (every app's icons.json). */
  name: IconName;
  /** Box size; the optical size and the weight follow it. */
  size?: IconSize;
  /** Filled: active, selected or status. Outline at rest. */
  filled?: boolean;
  /** Accessible name, for an icon that carries meaning alone; without it the icon is decorative. */
  label?: string;
}
