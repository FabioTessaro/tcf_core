/**
 * A life bar's colour: the severity of the message or toast it runs along,
 * or the accent (a carousel's autoplay, 11.01).
 */
export type LifeTone = "info" | "success" | "warning" | "danger" | "accent";

export interface LifeBarProps {
  /** The life in ms: the bar empties linearly over it. */
  duration: number;
  tone?: LifeTone;
  /** Hold the bar (hover, focus on the message). */
  paused?: boolean;
}
