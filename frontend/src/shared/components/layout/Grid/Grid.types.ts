export interface GridProps {
  /**
   * As many columns as fit, each at least 240 px (160 on phones), for cards
   * and tiles; items ignore their spans.
   */
  autoFit?: boolean;
  /** The element: "ul" for a grid of similar items (give them <li>). */
  as?: string;
}
