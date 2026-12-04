import type { SpaceStep } from "../Stack";

export type InlineGap = Extract<SpaceStep, "1" | "2" | "3" | "4">;

export interface InlineProps {
  /** The gap across and down: 4, 8, 12 or 16 px. */
  gap?: InlineGap;
  /** Start (default); end for dialog and form actions (primary last); between for headers. */
  align?: "start" | "end" | "between" | "center";
  /** Items of different heights align on their centres; baseline for text beside numbers. */
  cross?: "center" | "baseline" | "start" | "end";
  wrap?: boolean;
  /** On phones items stack full width (button rows). */
  stackOnPhone?: boolean;
  /** The element: "ul" for a row of tags or chips (give them <li>). */
  as?: string;
}
