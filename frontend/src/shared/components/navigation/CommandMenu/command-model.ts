// The command menu's rows: grouped, ranked matches of the actions, then the
// quick matches, then the deep results (or the row that runs the deep
// search). Pure, so the ranking is tested on its own.
import type { CommandItem } from "./CommandMenu.types";

export type CommandRow =
  { kind: "item"; item: CommandItem; group: string } | { kind: "deep"; group: string };

const normalise = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

/** 3 label starts with the query, 2 a word of it does, 1 it (or a keyword) contains it; 0 no match. */
export function rank(item: CommandItem, query: string): number {
  const q = normalise(query);
  if (!q) return 1;
  const label = normalise(item.label);
  if (label.startsWith(q)) return 3;
  if (label.split(/[\s\-_/·]+/).some((word) => word.startsWith(q))) return 2;
  const other = [item.description ?? "", ...(item.keywords ?? [])].map(normalise);
  return label.includes(q) || other.some((text) => text.includes(q)) ? 1 : 0;
}

/** Matching items, best first (stable within a rank). */
export function matchItems(items: readonly CommandItem[], query: string): CommandItem[] {
  return items
    .map((item, index) => ({ item, index, score: rank(item, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((entry) => entry.item);
}

/** Rows in groups, each group's rows together, groups in first-seen order. */
export function grouped(items: readonly CommandItem[], fallback: string): CommandRow[] {
  const groups = new Map<string, CommandItem[]>();
  for (const item of items) {
    const name = item.group ?? fallback;
    groups.set(name, [...(groups.get(name) ?? []), item]);
  }
  return [...groups].flatMap(([group, list]) =>
    list.map((item): CommandRow => ({ kind: "item", item, group })),
  );
}

export const DEEP_MAX = 5;
