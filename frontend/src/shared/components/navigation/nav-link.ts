// Navigation destinations shared by the side bar, bottom navigation and
// title bar: a resolved label (already translated), an icon and a target.
// The shell maps the manifest's NavItem (sdk/nav.types) onto these in
// phase 7; components only mark the current one (aria-current="page").
import type { RouteLocationRaw } from "vue-router";
import { RouterLink } from "vue-router";

import type { IconName } from "@/icon-names";

export interface NavLink {
  /** Identifies the link for `current`; defaults to the label. */
  key?: string;
  label: string;
  icon?: IconName;
  to?: RouteLocationRaw;
  href?: string;
  /** A count badge (0 hides it). */
  badge?: number;
  /** A dot badge: something new, without a count. */
  dot?: boolean;
  disabled?: boolean;
  /** Children: a second (and third) level. */
  items?: readonly NavLink[];
}

export const navKey = (link: NavLink): string => link.key ?? link.label;

/** The element and attributes that render LINK (a router link, an anchor or a button). */
export function navTarget(link: NavLink): { is: unknown; attrs: Record<string, unknown> } {
  if (link.disabled) return { is: "a", attrs: { "aria-disabled": "true", role: "link" } };
  if (link.to) return { is: RouterLink, attrs: { to: link.to } };
  if (link.href) return { is: "a", attrs: { href: link.href } };
  return { is: "button", attrs: { type: "button" } };
}

/** Whether LINK, or one of its descendants, is the current page. */
export function holdsCurrent(link: NavLink, current: string | undefined): boolean {
  if (current === undefined) return false;
  if (navKey(link) === current) return true;
  return (link.items ?? []).some((child) => holdsCurrent(child, current));
}
