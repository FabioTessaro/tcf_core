/** Spacing steps (01.03): 1 = 4, 2 = 8, 3 = 12, 4 = 16, 5 = 24, 6 = 32 px. */
export type SpaceStep = "1" | "2" | "3" | "4" | "5" | "6";

export interface StackProps {
  /**
   * The gap between items: 8 within an item, 16 between fields, 24 between
   * groups, 32 between sections. 24 and 32 drop one step on phones.
   */
  gap?: SpaceStep;
  /** Items fill the width (stretch) or keep their own (start). */
  align?: "stretch" | "start";
  /** Gap 0 and a 1 px line between items, for lists. */
  dividers?: boolean;
  /** The element: "ul" or "ol" for a stack of similar items (give them <li>). */
  as?: string;
}
