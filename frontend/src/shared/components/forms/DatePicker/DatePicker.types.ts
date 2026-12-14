import type { TextOverrides } from "@shared/i18n";
import type { FieldControlProps } from "@shared/composables";
import type { IsoDate, IsoInstant, IsoTime } from "@shared/utils";

/** A date, a range of dates, a time of day, or a moment (date and time in a zone). */
export type DatePickerMode = "date" | "range" | "time" | "datetime";

export interface DateRange {
  start: IsoDate | null;
  end: IsoDate | null;
}

export interface DatePickerProps extends FieldControlProps {
  /**
   * ISO 8601 in storage: "2026-11-28" (date), { start, end } (range),
   * "14:30" (time), "2026-11-28T13:30:00Z" (datetime, a UTC instant).
   */
  modelValue?: IsoDate | IsoTime | IsoInstant | DateRange | null;
  mode?: DatePickerMode;
  /**
   * Datetime: the zone whose clocks the user reads and types (the site's or
   * the user's; default the device's). Shown after the time.
   */
  zone?: string;
  /** Datetime: show the zone after the time (default when zone is set). */
  showZone?: boolean;
  /** The first and last days that can be chosen. */
  min?: IsoDate;
  max?: IsoDate;
  /** Other days that cannot be chosen (holidays, closed days). */
  isDisabled?: (date: IsoDate) => boolean;
  /** Minutes between the offered times (default 1: every minute; typing accepts any minute). */
  minuteStep?: number;
  /** The Today (date, range) or Now (time, date-time) button under the picker (default true). */
  showToday?: boolean;
  name?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "dialog" | "form" | "loading" | "severity">;
}
