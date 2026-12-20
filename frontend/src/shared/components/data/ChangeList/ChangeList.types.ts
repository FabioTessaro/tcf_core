import type { TextOverrides } from "@shared/i18n";

/** One field of a record that changed, with its value before and after. */
export interface FieldChange {
  /** The field's name; also the key. */
  field: string;
  /** What people call the field; default its name. */
  label?: string;
  before: unknown;
  after: unknown;
}

export interface ChangeListProps {
  /** The fields that changed, in the order to show them. */
  changes: readonly FieldChange[];
  /** What the list is, for screen readers; default "Changes". */
  ariaLabel?: string;
  /** The stand-in the server writes for a secret's value: shown as "Hidden". */
  hiddenValue?: string;
  /**
   * How a value is written; default: text as it is, other values as their
   * JSON. Empty values are never passed: they show as "Empty".
   */
  format?: (value: unknown, change: FieldChange) => string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common.changeList`. */
  texts?: TextOverrides<"changeList">;
}
