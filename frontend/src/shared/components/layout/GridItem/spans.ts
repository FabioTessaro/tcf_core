// Spans of a grid item per breakpoint (02.04): a breakpoint left out takes
// the next larger one's span, limited to its own columns; phones default to
// the full width.
import type { GridSpans } from "./GridItem.types";

export const columns = { desktop: 12, tablet: 8, phone: 4 } as const;

export function resolveSpans(span: number | GridSpans | undefined): Required<GridSpans> {
  const given: GridSpans = typeof span === "number" ? { desktop: span } : (span ?? {});
  const clamp = (value: number, max: number) => Math.min(Math.max(Math.round(value), 1), max);
  const desktop = clamp(given.desktop ?? columns.desktop, columns.desktop);
  const tablet = clamp(given.tablet ?? desktop, columns.tablet);
  const phone = clamp(given.phone ?? columns.phone, columns.phone);
  return { desktop, tablet, phone };
}
