// How a data table shows a value (10.01.2): the text of a cell for its
// column's type, used by cells, cards, copied ranges and filter chips.
import { formatDate, formatNumber, isIsoDate } from "@shared/utils";

import { matchStatus } from "../StatusIndicator/status-rules";

import type { DataTableColumn } from "./DataTable.types";

/** Text and ids left, numbers right, yes/no centred (the column may say otherwise). */
export function alignOf<T>(column: DataTableColumn<T>): "start" | "center" | "end" {
  if (column.align) return column.align;
  if (column.type === "number") return "end";
  if (column.type === "boolean") return "center";
  return "start";
}

/** The cell's text. WORDS: the locale's yes and no. */
export function cellText<T>(
  value: unknown,
  column: DataTableColumn<T>,
  row: T,
  locale: string,
  words: { yes: string; no: string },
): string {
  if (column.format) return column.format(value, row);
  if (column.type === "boolean") return value ? words.yes : words.no;
  if (value === undefined || value === null || value === "") return "";
  switch (column.type) {
    case "number":
      return typeof value === "number"
        ? formatNumber(value, locale, {
            minFractionDigits: column.decimals,
            maxFractionDigits: column.decimals,
          })
        : String(value);
    case "date": {
      const day = String(value).slice(0, 10);
      return isIsoDate(day) ? formatDate(day, locale) : String(value);
    }
    case "status":
      return (
        matchStatus(column.statusRules ?? [], value, row as Record<string, unknown> | undefined)
          ?.label ?? String(value)
      );
    default:
      return String(value);
  }
}
