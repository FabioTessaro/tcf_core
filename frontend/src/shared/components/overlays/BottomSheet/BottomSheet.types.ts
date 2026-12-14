import type { TextOverrides } from "@shared/i18n";

export interface BottomSheetProps {
  /** Shown (v-model:open). */
  open: boolean;
  /** Names the sheet: the object it acts on ("INL-0420"). */
  title: string;
  /** A second line, mono: an identifier. */
  subtitle?: string;
  /**
   * No scrim, the page stays usable, and the sheet rests as a 64 px peek;
   * for a detail that follows the page, such as a viewer. Rare.
   */
  persistent?: boolean;
  /** Show the × (forms); otherwise it is there for screen readers only. */
  closable?: boolean;
  /** The current inner step: changing it slides the new step in from the right. */
  step?: string | number;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "loading">;
}
