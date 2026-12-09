import type { TextOverrides } from "@shared/i18n";
import type { FieldControlProps } from "@shared/composables";

export interface ToggleSwitchProps extends Omit<FieldControlProps, "variant" | "size" | "fluid"> {
  modelValue?: boolean;
  /** The setting it turns on ("Email on release"), not "On / Off". */
  label?: string;
  description?: string;
  /** The label before the switch (settings lists) or after it (inline, default). */
  labelPlacement?: "start" | "end";
  /**
   * The change reaches the server: the switch moves at once, shows a spinner
   * while this runs and moves back if it throws (its message as the error).
   */
  save?: (value: boolean) => Promise<unknown>;
  /** Busy from outside (the parent saves). */
  pending?: boolean;
  /** Track and thumb lean 10° (brand-forward surfaces; one style per screen). */
  slanted?: boolean;
  name?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "form…": "…" }. */
  texts?: TextOverrides<"form" | "loading">;
}
