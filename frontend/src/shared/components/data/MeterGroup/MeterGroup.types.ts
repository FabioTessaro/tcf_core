import type { TextOverrides } from "@shared/i18n";

export interface MeterPart {
  label: string;
  value: number;
  /**
   * A colour instead of the next in the palette (accent 100 · 60 · 30, ink
   * 80 · 40). Colour is not meaning: pass and fail still say so in the label.
   */
  color?: string;
}

/** Vertical: one column per item, each with a value per part. */
export interface MeterColumn {
  label: string;
  /** In the order of parts. */
  values: readonly number[];
}

export interface MeterGroupProps {
  /** The title above the bar ("Intake system · mass"). */
  label?: string;
  /** Parts of one total, largest first or in the order of the process. Six at most (four on phones), then "Other". */
  parts: readonly MeterPart[];
  /** The whole (capacity, budget); the rest is the lighter track. Default: the sum of the parts. */
  max?: number;
  /** The unit after every value ("kg"). */
  unit?: string;
  /** Digits after the decimal mark (default up to 2). */
  decimals?: number;
  /** The bar 4 instead of 8. */
  compact?: boolean;
  /** Show "2.56 of 3.00 kg" (or the total) beside the title (default true). */
  showTotal?: boolean;
  /** Vertical: one column per item (parts name the segments; their values are unused). */
  columns?: readonly MeterColumn[];
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "meter…": "…" }. */
  texts?: TextOverrides<"meter">;
}
