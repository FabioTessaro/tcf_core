/** Columns a block spans per breakpoint (12 desktop, 8 tablet, 4 phone). */
export interface GridSpans {
  desktop?: number;
  tablet?: number;
  phone?: number;
}

export interface GridItemProps {
  /**
   * The span: a number (desktop) or one per breakpoint. A breakpoint left out
   * takes the next larger one's span, limited to its columns; phones default
   * to the full width. Common spans: 8 + 4, 6 + 6, 4 × 3, 3 × 4.
   */
  span?: number | GridSpans;
  /** The element: "li" inside a list grid. */
  as?: string;
}
