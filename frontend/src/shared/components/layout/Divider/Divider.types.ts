/**
 * Default 1 px --border; strong 1.5 px ink (under section titles and table
 * headers only); dashed for read-only areas; slanted: a 1 × 12 stroke at 10°
 * between items of a path (vertical, its default), or horizontal: a line
 * broken by that stroke (on either side of a label).
 */
export type DividerVariant = "default" | "strong" | "dashed" | "slanted";

export interface DividerProps {
  variant?: DividerVariant;
  /** Default horizontal; slanted defaults to vertical (between path items). */
  orientation?: "horizontal" | "vertical";
  /** A label in the line: centred ("or"), or at the start (a section name). */
  label?: string;
  labelPosition?: "center" | "start";
  /** Lists: start at the text, after the icon (desktop); phones run from the 16 px inset. */
  inset?: boolean;
  /** Margin around it: none (in bars and lists), 16 (default), 24 between sections. */
  spacing?: "none" | "default" | "section";
  /** Vertical: the full height of what it splits, instead of 20 centred (bars). */
  stretch?: boolean;
  /**
   * Hidden from assistive technology (default). False: a thematic break
   * (<hr>) between unrelated content, or a vertical separator.
   */
  decorative?: boolean;
}
