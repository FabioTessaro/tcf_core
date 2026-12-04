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
