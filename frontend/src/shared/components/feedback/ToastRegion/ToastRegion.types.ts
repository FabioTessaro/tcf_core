import type { TextOverrides } from "@shared/i18n";

/** One position per app (desktop); phones always use the bottom. */
export type ToastPosition =
  "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";

export interface ToastRegionProps {
  /** Default top-left. */
  position?: ToastPosition;
  /** The optional 10° cut, on the side away from the screen edge. */
  cut?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "loading" | "toast">;
}
