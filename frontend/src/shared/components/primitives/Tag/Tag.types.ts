import type { IconName } from "@/icon-names";

/** Tag fills (03.17): neutral, accent, severity (only for facts that matter), contrast. */
export type TagFill = "neutral" | "accent" | "success" | "warning" | "danger" | "contrast";

/** A rule choosing a tag's icon from its label; rules run top to bottom, the first match wins. */
export interface TagIconRule {
  /** A label, a list of labels, a pattern, or a test of the label. */
  match: string | readonly string[] | RegExp | ((label: string) => boolean);
  /** The icon, or null for none. */
  icon: IconName | null;
}

export interface TagProps {
  /** The text; the default slot replaces it (the icon rules then need LABEL). */
  label?: string;
  fill?: TagFill;
  /** Ink, uppercase, with the 10° cut on its right end; never an icon. */
  cut?: boolean;
  /**
   * The leading icon: a name; "auto", the severity's icon (success, warning,
   * danger, accent); or chosen by ICON-RULES.
   */
  icon?: IconName | "auto";
  iconRules?: readonly TagIconRule[];
}
