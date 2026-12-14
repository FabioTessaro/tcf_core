// Breakpoints in em, as $breakpoint in src/styles/themes/_tokens.scss (media
// queries cannot read custom properties; the tokens contract test keeps the
// two equal). Phone ≤ 640 px, tablet 641–1024, desktop 1025–1440, wide > 1440.
export const breakpoints = {
  tablet: "40.0625em",
  desktop: "64.0625em",
  wide: "90.0625em",
} as const;

/** The phone media query: below the tablet breakpoint (01.04). */
export const phoneQuery = `(width < ${breakpoints.tablet})`;

/** Tablets (641–1024): the side bar collapses to its rail (07.07). */
export const tabletQuery = `(${breakpoints.tablet} <= width < ${breakpoints.desktop})`;

/**
 * A detail panel docks beside the content from 1280 px; below, it is a
 * drawer (07.07.4). Not a layout breakpoint, so it is not in $breakpoint.
 */
export const dockQuery = "(width >= 80em)";
