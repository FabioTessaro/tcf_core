import type { TextOverrides } from "@shared/i18n";

/** The host of the global context menu, mounted once by the app. */
export interface PageMenuHostProps {
  /** Replaces built-in texts (FE-I18N-005): "This page", "Anywhere". */
  texts?: TextOverrides<"contextMenu" | "menu">;
}
