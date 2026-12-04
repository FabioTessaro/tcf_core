export interface CenterProps {
  /** Across (default), or across and down for a single message in an empty region. */
  axis?: "across" | "both";
  /** The maximum width: text 640, forms 480, or the content's own width. */
  measure?: "text" | "form" | "content";
}
