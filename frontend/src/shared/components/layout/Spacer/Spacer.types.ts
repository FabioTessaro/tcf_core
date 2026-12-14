export interface SpacerProps {
  /**
   * Leave it out for a flexible spacer that pushes items to the ends (in a
   * column, at least 8 px). A fixed spacer is 16, 24 or 32 px between groups;
   * 32 becomes 24 on phones.
   */
  size?: "4" | "5" | "6";
}
