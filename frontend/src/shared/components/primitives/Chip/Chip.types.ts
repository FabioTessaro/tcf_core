import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";

/** Chip kinds (03.05): a value the user added and can remove, or a filter they switch. */
export type ChipKind = "value" | "filter";

export interface ChipProps {
  label: string;
  kind?: ChipKind;
  /** Filter chips: switched on (v-model:selected). */
  selected?: boolean;
  /** Value chips: show the × (default true). */
  removable?: boolean;
  disabled?: boolean;
  /** A leading icon. */
  icon?: IconName;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "chip…": "…" }. */
  texts?: TextOverrides<"chip">;
}
