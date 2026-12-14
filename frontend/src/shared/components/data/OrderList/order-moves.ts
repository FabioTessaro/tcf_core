// Moving items of an ordered list (10.03, 10.06): one item or a block of
// selected ones, a step up or down, or to the top or the bottom; a dragged
// item lands before or after another. Selected items keep their own order
// and move together; a block at an edge stays.

export type MoveDirection = "top" | "up" | "down" | "bottom";

export interface Keyed {
  key: string | number;
}

export function moveItems<T extends Keyed>(
  items: readonly T[],
  keys: ReadonlySet<T["key"]>,
  direction: MoveDirection,
): T[] {
  const chosen = items.filter((item) => keys.has(item.key));
  const rest = items.filter((item) => !keys.has(item.key));
  if (!chosen.length) return [...items];
  if (direction === "top") return [...chosen, ...rest];
  if (direction === "bottom") return [...rest, ...chosen];
  const result = [...items];
  const step = direction === "up" ? -1 : 1;
  const order = direction === "up" ? result.keys() : [...result.keys()].reverse();
  for (const index of order) {
    const item = result.at(index);
    const target = index + step;
    const other = result.at(target);
    if (!item || !keys.has(item.key) || target < 0 || !other || keys.has(other.key)) continue;
    result.splice(index, 1, other);
    result.splice(target, 1, item);
  }
  return result;
}

/** ITEMS with the MOVED ones (in their order) placed before or after TARGET. */
export function dropItems<T extends Keyed>(
  items: readonly T[],
  moved: readonly T[],
  target: T["key"] | undefined,
  position: "before" | "after" | "inside",
): T[] {
  const keys = new Set(moved.map((item) => item.key));
  const rest = items.filter((item) => !keys.has(item.key));
  let at = target === undefined ? rest.length : rest.findIndex((item) => item.key === target);
  if (at < 0) at = rest.length;
  else if (position === "after") at += 1;
  return [...rest.slice(0, at), ...moved, ...rest.slice(at)];
}
