import type { TextOverrides } from "@shared/i18n";

/** TooltipHost draws the tooltip v-tooltip asks for. */
export interface TooltipHostProps {
  /** Replaces built-in texts (FE-I18N-005): the shortcut keys' names. */
  texts?: TextOverrides<"keys">;
}
