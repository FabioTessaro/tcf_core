/** Which pane keeps a fixed width (02.10); none: two equal halves. */
export type SplitFixed = "start" | "end" | "none";

/** Fixed pane widths: 280, 320 (default), 360. */
export type SplitPaneSize = "s" | "m" | "l";

export interface SplitProps {
  fixed?: SplitFixed;
  paneSize?: SplitPaneSize;
  /** No gap and a 1 px line between the panes (default), or a 24 px gap. */
  divider?: boolean;
  /** Names the start pane as a region, when both panes hold their own controls. */
  startLabel?: string;
  endLabel?: string;
}
