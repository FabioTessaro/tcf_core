import type { TextOverrides } from "@shared/i18n";
import type { FieldControlProps } from "@shared/composables";

/** A preset colour: brand and division colours, named for screen readers ("Accent blue"). */
export interface ColourSwatch {
  /** "#2450D6". */
  value: string;
  label: string;
}

/** swatches: the presets inline (default); field: a field with a preview and the value; compact: a swatch button. */
export type ColourPickerDisplay = "swatches" | "field" | "compact";

export interface ColourPickerProps extends FieldControlProps {
  /** Stored as HEX: "#2450D6". */
  modelValue?: string | null;
  swatches?: readonly ColourSwatch[];
  display?: ColourPickerDisplay;
  /** The free picker (area, hue, values) besides the swatches: opt-in per use. */
  custom?: boolean;
  /** The colour is used for text or tags: show its contrast on white. */
  contrast?: boolean;
  name?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "form" | "loading">;
}
