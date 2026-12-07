export interface PickItem {
  key: string | number;
  label: string;
}

export interface PickListProps<T extends PickItem = PickItem> {
  /** What can be chosen (v-model:source). */
  source: readonly T[];
  /** What is chosen, in order (v-model:target). */
  target: readonly T[];
  /** The lists' titles (default "Available", "Selected"). */
  sourceTitle?: string;
  targetTitle?: string;
  /** A filter on each list. */
  filter?: boolean;
  /** The chosen list's order matters: it can be reordered (drag, Ctrl + ↑ ↓). Default true. */
  ordered?: boolean;
  /** Rows shown before the lists scroll (6–10; default 8). */
  rows?: number;
  disabled?: boolean;
}
