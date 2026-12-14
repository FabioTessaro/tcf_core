import type { TextOverrides } from "@shared/i18n";
import type { NavLink } from "../nav-link";

export interface BottomNavProps {
  /** The top destinations; past four the fourth slot becomes More. */
  items: readonly NavLink[];
  /** Names the navigation ("Main"). */
  label: string;
  /** The current destination's key (aria-current="page"). */
  current?: string;
  /** Step aside while the page scrolls down (back on the first scroll up). */
  hideOnScroll?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "menu">;
}
