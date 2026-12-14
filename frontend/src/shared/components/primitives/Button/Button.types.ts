import type { TextOverrides } from "@shared/i18n";
import type { RouteLocationRaw } from "vue-router";

import type { IconName } from "@/icon-names";

/** What the action does (04.01.2). No info: info is the accent, use primary or secondary. */
export type ButtonSeverity =
  "primary" | "secondary" | "success" | "warning" | "danger" | "contrast";

/**
 * How important it is: solid for the one main action, outlined for
 * alternatives, text for low emphasis (a fill on hover), subtle for the
 * lowest (the label turns accent and underlines on hover, no fill: dense
 * rows, toolbars on busy surfaces); link for navigation styled as text.
 */
export type ButtonFill = "solid" | "outlined" | "text" | "subtle" | "link";

/** Heights 28 · 36 · 44 (the default follows density). */
export type ButtonSize = "s" | "m" | "l";

/** Square by default; slanted (both sides at 10°) per product area. */
export type ButtonShape = "square" | "slanted";

/** Leading by default; trailing for direction or leaving; top in bottom bars. */
export type ButtonIconPosition = "start" | "end" | "top";

export interface ButtonProps {
  /** The visible label; for an icon-only button its name (aria-label and tooltip). */
  label: string;
  severity?: ButtonSeverity;
  fill?: ButtonFill;
  size?: ButtonSize;
  shape?: ButtonShape;
  icon?: IconName;
  iconPosition?: ButtonIconPosition;
  /** Only the icon shows; the label names it. */
  iconOnly?: boolean;
  type?: "button" | "submit" | "reset";
  /** Navigation: renders a link (an <a>), never a button. */
  href?: string;
  /** Navigation inside the portal: a router link. */
  to?: RouteLocationRaw;
  disabled?: boolean;
  /**
   * Why it is disabled: the button stays focusable (aria-disabled) and the
   * reason shows as its tooltip. Without it the button is really disabled.
   */
  disabledReason?: string;
  /** Busy: clicks are ignored, a spinner replaces the icon. */
  loading?: boolean;
  /** The label while loading, the -ing form ("Releasing…"). */
  loadingLabel?: string;
  /** Show the success confirmation for 1.2 s (v-model:success); not for danger. */
  success?: boolean;
  /** The label of the confirmation ("Released"). */
  successLabel?: string;
  /** A count (1–99, then 99+; hidden at 0), or true for a dot. */
  badge?: number | boolean;
  /** What the badge means, part of the name ("3 pending"). */
  badgeLabel?: string;
  /** Floats over moving content (canvas, map, long lists): a shadow. */
  raised?: boolean;
  /** Spans its container (mobile forms and sheets). */
  fullWidth?: boolean;
  /** A tooltip; icon-only buttons have their label by default. */
  tooltip?: string;
  /** The shortcut shown in the tooltip. */
  shortcut?: readonly string[];
  /**
   * The 10° cut: by default on primary solid and outlined labelled buttons.
   * False drops it (the main part of a split button, inner group items);
   * true puts it on the far end of a joined control (the toggle of a
   * slanted split button, the last item of a primary group).
   */
  cut?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "loading">;
}
