export interface OrderItem {
  key: string | number;
  label: string;
}

export interface OrderListProps<T extends OrderItem = OrderItem> {
  /** The items in their order (v-model). About 50 at most; longer lists are tables. */
  modelValue: readonly T[];
  /** The header ("Process steps"); with the count. */
  title: string;
  /** Checkboxes: several items move as a block. */
  checkboxes?: boolean;
  /** A filter on top; moving is off while it has text. */
  filter?: boolean;
  /** Position numbers before the labels (default true). */
  numbered?: boolean;
  disabled?: boolean;
}
