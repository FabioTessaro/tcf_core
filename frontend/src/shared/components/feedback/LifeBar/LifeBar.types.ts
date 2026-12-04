/** A life bar's severity colour: that of the message or toast it runs along. */
export type LifeTone = "info" | "success" | "warning" | "danger";

export interface LifeBarProps {
  /** The life in ms: the bar empties linearly over it. */
  duration: number;
  tone?: LifeTone;
  /** Hold the bar (hover, focus on the message). */
  paused?: boolean;
}
