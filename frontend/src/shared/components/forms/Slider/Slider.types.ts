import type { TextOverrides } from "@shared/i18n";
import type { FieldControlProps } from "@shared/composables";

export interface SliderProps extends Omit<FieldControlProps, "size" | "variant" | "readonly"> {
  /** One value, or a range [low, high] (two thumbs "Minimum" and "Maximum"). */
  modelValue?: number | readonly [number, number];
  min?: number;
  max?: number;
  step?: number;
  /** A tick at every step, or at the values given. */
  ticks?: boolean | readonly number[];
  /** The ends' values under the track. */
  labels?: boolean;
  /** How a value reads, with its unit ("40 %", "1 200 rpm"): bubble, labels and aria-valuetext. */
  format?: (value: number) => string;
  /** Vertical: only for levels and volumes. */
  orientation?: "horizontal" | "vertical";
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "form…": "…" }. */
  texts?: TextOverrides<"form">;
}
