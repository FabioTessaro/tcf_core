export interface NavDrawerProps {
  /** Shown (v-model:open). */
  open: boolean;
  /** Names the drawer (a dialog): "Menu", "Navigation", "Filters". */
  label: string;
  /** Left for navigation (default), right for an inspector. */
  position?: "left" | "right";
  /** Where focus starts: the close button (menu bars) or the first item (side bars). */
  initialFocus?: "close" | "first";
  /** The full screen instead of 85 % (a deep side bar on phones). */
  full?: boolean;
}
