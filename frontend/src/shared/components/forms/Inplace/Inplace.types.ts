import type { TextOverrides } from "@shared/i18n";

export interface InplaceProps {
  /** The value; the editing field works on a copy until it is saved. */
  modelValue?: unknown;
  /** The value as read ("1.24 kg"); default: the value as text. */
  text?: string;
  /** What is edited, for the name "Edit mass, 1.24 kg" (default: the FormField's label). */
  label?: string;
  /**
   * Saves on the server: while it runs the field shows "Saving…"; a
   * rejection keeps the field open with its message as the error.
   */
  save?: (value: unknown) => Promise<unknown>;
  readonly?: boolean;
  disabled?: boolean;
  /** Phones: edit in a bottom sheet (long values, pickers). */
  sheet?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "form" | "loading">;
}
