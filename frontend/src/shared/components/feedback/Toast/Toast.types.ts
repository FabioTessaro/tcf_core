import type { TextOverrides } from "@shared/i18n";
import type { Toast } from "@shared/composables";

/** The side the toast's 10° cut is on: away from the screen edge it sits at. */
export type ToastCut = "left" | "right";

export interface ToastProps {
  toast: Toast;
  /** The optional cut (desktop). */
  cut?: ToastCut;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "loading">;
}
