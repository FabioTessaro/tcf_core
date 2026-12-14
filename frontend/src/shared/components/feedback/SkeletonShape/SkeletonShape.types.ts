/**
 * Skeleton shapes (03.14): a text line (8 tall), a title line (10), a block
 * of the content's size, an avatar or icon tile (square).
 */
export type SkeletonShapeKind = "line" | "title" | "block" | "square";

export interface SkeletonShapeProps {
  shape?: SkeletonShapeKind;
  /** Width, as the content's (a CSS length or percentage); lines default to 100%. */
  width?: string;
  /** Height of a block, or side of a square (a CSS length). */
  height?: string;
  /** On a dark surface (a viewer), whatever the theme. */
  onDark?: boolean;
}
