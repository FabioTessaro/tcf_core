// Helpers shared by the media components (11): an item's key and name, and
// the justified rows of a mixed-ratio gallery (11.03.1).
import type { MediaItem, MediaKey } from "./Gallery.types";

export const mediaKey = (item: MediaItem): MediaKey => item.key ?? item.src;

/** The name of a tile, slide or viewer: its title, else its alt text. */
export const mediaName = (item: MediaItem): string => item.title ?? item.alt;

/** The width-to-height ratio, when the item says its size. */
export const mediaRatio = (item: MediaItem): number | undefined =>
  item.width && item.height ? item.width / item.height : undefined;

export interface JustifiedRow {
  /** Indices of the items in the row. */
  items: number[];
  /** The row's height, px. */
  height: number;
}

/**
 * Justified rows (11.03.1, mixed ratios): rows keep one height and widths
 * follow the images. Items join a row at HEIGHT until it is full; the row
 * then shrinks to fit WIDTH exactly. The last row keeps HEIGHT and does
 * not stretch.
 */
export function justifyRows(
  ratios: readonly number[],
  width: number,
  height: number,
  gap: number,
): JustifiedRow[] {
  const rows: JustifiedRow[] = [];
  let row: number[] = [];
  let sum = 0;
  ratios.forEach((ratio, index) => {
    row.push(index);
    sum += ratio;
    const gaps = gap * (row.length - 1);
    if (sum * height + gaps >= width) {
      rows.push({ items: row, height: (width - gaps) / sum });
      row = [];
      sum = 0;
    }
  });
  if (row.length) rows.push({ items: row, height });
  return rows;
}
