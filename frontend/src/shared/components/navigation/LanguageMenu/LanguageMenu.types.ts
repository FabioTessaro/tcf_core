import type { TextOverrides } from "@shared/i18n";

/** A language the user can choose: its code and its name in that language ("Italiano"). */
export interface LanguageOption {
  code: string;
  name: string;
}

export interface LanguageMenuProps {
  /** The languages offered; shown even when there is only one, so the choice is always visible. */
  languages: readonly LanguageOption[];
  /** The code of the active language (v-model). */
  modelValue: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "language…": "…" }. */
  texts?: TextOverrides<"language" | "badge" | "button" | "close" | "keys" | "loading" | "menu">;
}
