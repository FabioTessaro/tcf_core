import type { ChipProps } from "../Chip";

/** One chip of a group: its props and a stable key. */
export interface ChipItem extends ChipProps {
  key: string | number;
}

export interface ChipGroupProps {
  chips: readonly ChipItem[];
  /** Names the list for screen readers ("Materials", "Filters"). */
  label?: string;
}
