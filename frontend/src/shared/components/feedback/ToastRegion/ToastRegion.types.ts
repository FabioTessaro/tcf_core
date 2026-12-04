/** One position per app (desktop); phones always use the bottom. */
export type ToastPosition =
  "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";

export interface ToastRegionProps {
  /** Default top-left. */
  position?: ToastPosition;
  /** The optional 10° cut, on the side away from the screen edge. */
  cut?: boolean;
}
