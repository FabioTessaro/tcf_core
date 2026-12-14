/** Where the bar sticks (02.12): page and table headers at the top, action bars at the bottom. */
export type StickyEdge = "top" | "bottom";

export interface StickyProps {
  edge?: StickyEdge;
}
