// The tree table's model (10.09): pure functions over rows nested in their
// parents' `children` (or another field). The body is a flat list of the
// rows whose ancestors are open, each with its level, set size and place;
// siblings sort among themselves; a filter keeps the path to each match;
// parents sum their leaves; selection may cascade (the tree's rules,
// shared with the tree, 10.08). Structure changes are the owner's: the
// table emits a move, and applyTreeMove applies one to plain arrays.
import type { DropPosition } from "@shared/composables";

import type { Aggregate, DataTableColumn, DataTableKey, DataTableRecord } from "../DataTable";
import { cellValue } from "../DataTable";
import { aggregate } from "../DataTable/table-model";
import { checkStates, toggleCascade, type CheckState } from "../Tree";
import type { TreeNode } from "../Tree";

/** The loaded children of a row (undefined: none given, maybe not loaded yet). */
export type ChildrenOf<T> = (row: T) => readonly T[] | undefined;

/** The children of ROW in FIELD, or those LOADED for it (lazy). */
export function childrenIn<T extends DataTableRecord>(
  field: string,
  loaded: ReadonlyMap<string, readonly T[]>,
): ChildrenOf<T> {
  return (row) => {
    const own: unknown = Reflect.get(row, field);
    return Array.isArray(own) ? (own as readonly T[]) : loaded.get(String(row.key));
  };
}

/** A row that opens: it has children, or `hasChildren: true` with none loaded yet (lazy). */
export function canOpen<T extends DataTableRecord>(row: T, children: ChildrenOf<T>): boolean {
  const own = children(row);
  if (own) return own.length > 0;
  return Reflect.get(row, "hasChildren") === true;
}

/** Every loaded row, depth first, with its ancestors. */
export function* walkRows<T>(
  roots: readonly T[],
  children: ChildrenOf<T>,
  ancestors: readonly T[] = [],
): Generator<{ row: T; ancestors: readonly T[] }> {
  for (const row of roots) {
    yield { row, ancestors };
    const below = children(row);
    if (below) yield* walkRows(below, children, [...ancestors, row]);
  }
}

/** The deepest level loaded (1: roots only). */
export function depthOf<T>(roots: readonly T[], children: ChildrenOf<T>): number {
  let depth = 0;
  for (const { ancestors } of walkRows(roots, children))
    depth = Math.max(depth, ancestors.length + 1);
  return depth;
}

export interface TreeEntry<T> {
  row: T;
  /** 1 for roots. */
  level: number;
  parent: T | undefined;
  setsize: number;
  posinset: number;
  expandable: boolean;
  expanded: boolean;
  /** Filtering with path: kept for a match below it. */
  pathOnly: boolean;
  ancestors: readonly T[];
}

export interface FlattenOptions<T> {
  children: ChildrenOf<T>;
  isOpen: (row: T) => boolean;
  /** Only these show (a filter's matches and their paths). */
  shown?: ReadonlySet<DataTableKey>;
  /** Kept as the path to a match: muted, and open. */
  pathOnly?: ReadonlySet<DataTableKey>;
  /** Orders siblings (the sort, inside each parent). */
  order?: (siblings: readonly T[]) => readonly T[];
}

/** The body's rows, top to bottom: ROOTS and every row whose ancestors are all open. */
export function flattenTree<T extends DataTableRecord>(
  roots: readonly T[],
  options: FlattenOptions<T>,
): TreeEntry<T>[] {
  const entries: TreeEntry<T>[] = [];
  const order = options.order ?? ((rows) => rows);
  const walk = (rows: readonly T[], level: number, ancestors: readonly T[]) => {
    const shown = options.shown;
    const siblings = order(shown ? rows.filter((row) => shown.has(row.key)) : rows);
    siblings.forEach((row, index) => {
      const pathOnly = !!options.pathOnly?.has(row.key);
      const expandable = canOpen(row, options.children);
      const expanded = expandable && (pathOnly || options.isOpen(row));
      entries.push({
        row,
        level,
        parent: ancestors.at(-1),
        setsize: siblings.length,
        posinset: index + 1,
        expandable,
        expanded,
        pathOnly,
        ancestors,
      });
      const below = options.children(row);
      if (expanded && below) walk(below, level + 1, [...ancestors, row]);
    });
  };
  walk(roots, 1, []);
  return entries;
}

export interface TreeMatches {
  /** The rows that match. */
  matches: Set<DataTableKey>;
  /** Their ancestors that do not match themselves: kept, muted and open. */
  path: Set<DataTableKey>;
  /** Both: every row that shows. */
  shown: Set<DataTableKey>;
}

/** The rows passing TEST, and the paths to them. */
export function matchTree<T extends DataTableRecord>(
  roots: readonly T[],
  children: ChildrenOf<T>,
  test: (row: T) => boolean,
): TreeMatches {
  const matches = new Set<DataTableKey>();
  const path = new Set<DataTableKey>();
  for (const { row, ancestors } of walkRows(roots, children)) {
    if (!test(row)) continue;
    matches.add(row.key);
    for (const ancestor of ancestors) path.add(ancestor.key);
  }
  for (const key of matches) path.delete(key);
  return { matches, path, shown: new Set([...matches, ...path]) };
}

/** The rows under ROW that have no children of their own (ROW itself when it has none). */
export function leavesOf<T>(row: T, children: ChildrenOf<T>): T[] {
  const below = children(row);
  if (!below?.length) return [row];
  return below.flatMap((child) => leavesOf(child, children));
}

/**
 * Each parent's totals (10.09.1): for every column with an aggregate, the
 * aggregate of its leaves. Leaves keep their own values.
 */
export function parentTotals<T extends DataTableRecord>(
  roots: readonly T[],
  children: ChildrenOf<T>,
  columns: readonly DataTableColumn<T>[],
): Map<DataTableKey, Record<string, number>> {
  const totals = new Map<DataTableKey, Record<string, number>>();
  const summed = columns.filter((column) => column.aggregate);
  if (!summed.length) return totals;
  for (const { row } of walkRows(roots, children)) {
    if (!children(row)?.length) continue;
    const leaves = leavesOf(row, children);
    totals.set(
      row.key,
      Object.fromEntries(
        summed.map((column) => [
          column.key,
          aggregate(leaves, column, column.aggregate as Aggregate),
        ]),
      ),
    );
  }
  return totals;
}

/** The totals row: every column's aggregate over the leaves of ROOTS. */
export function treeTotals<T extends DataTableRecord>(
  roots: readonly T[],
  children: ChildrenOf<T>,
  columns: readonly DataTableColumn<T>[],
): Record<string, number> {
  const leaves = roots.flatMap((row) => leavesOf(row, children));
  return Object.fromEntries(
    columns
      .filter((column) => column.aggregate)
      .map((column) => [column.key, aggregate(leaves, column, column.aggregate as Aggregate)]),
  );
}

// --- Cascading selection (the tree's rules) ---------------------------------------------

const asNodes = <T>(rows: readonly T[]) => rows as unknown as readonly TreeNode[];
const asNodeChildren = <T>(children: ChildrenOf<T>) =>
  children as unknown as (node: TreeNode) => readonly TreeNode[] | undefined;

/**
 * Each row's state in a cascading selection: a parent is checked when all
 * its rows below are, mixed when some are; leaves follow the keys.
 */
export function cascadeStates<T extends DataTableRecord>(
  roots: readonly T[],
  selected: ReadonlySet<DataTableKey>,
  children: ChildrenOf<T>,
): Map<DataTableKey, CheckState> {
  return checkStates(asNodes(roots), selected, asNodeChildren(children));
}

/** Toggle ROW with its rows below; parents follow their children. Returns the selected keys. */
export function cascadeSelect<T extends DataTableRecord>(
  roots: readonly T[],
  selected: ReadonlySet<DataTableKey>,
  row: T,
  children: ChildrenOf<T>,
): DataTableKey[] {
  return toggleCascade(
    asNodes(roots),
    selected,
    row as unknown as TreeNode,
    asNodeChildren(children),
  );
}

// --- Structure: where a row moves ---------------------------------------------------------

/** A row moved before or after TARGET (same level), or inside it (its last child). */
export interface TreeTableMove<T> {
  row: T;
  target: T;
  position: DropPosition;
}

export interface Siblings<T> {
  parent: T | undefined;
  siblings: readonly T[];
  index: number;
}

/** ROW's parent, its siblings (itself included) and its place among them. */
export function siblingsOf<T extends DataTableRecord>(
  roots: readonly T[],
  key: DataTableKey,
  children: ChildrenOf<T>,
): Siblings<T> | undefined {
  const find = (rows: readonly T[], parent: T | undefined): Siblings<T> | undefined => {
    const index = rows.findIndex((row) => row.key === key);
    if (index >= 0) return { parent, siblings: rows, index };
    for (const row of rows) {
      const found = find(children(row) ?? [], row);
      if (found) return found;
    }
    return undefined;
  };
  return find(roots, undefined);
}

/** False when TARGET is ROW or below it: a row cannot move into itself. */
export function canMoveTo<T extends DataTableRecord>(
  row: T,
  target: T,
  children: ChildrenOf<T>,
): boolean {
  if (row.key === target.key) return false;
  for (const { row: below } of walkRows(children(row) ?? [], children))
    if (below.key === target.key) return false;
  return true;
}

/** The structure actions as moves: indent (into the row above), outdent (after the parent), up, down. */
export function structureMove<T extends DataTableRecord>(
  roots: readonly T[],
  row: T,
  kind: "indent" | "outdent" | "up" | "down",
  children: ChildrenOf<T>,
): TreeTableMove<T> | undefined {
  const place = siblingsOf(roots, row.key, children);
  if (!place) return undefined;
  const before = place.siblings[place.index - 1];
  const after = place.siblings[place.index + 1];
  switch (kind) {
    case "indent":
      return before ? { row, target: before, position: "inside" } : undefined;
    case "outdent":
      return place.parent ? { row, target: place.parent, position: "after" } : undefined;
    case "up":
      return before ? { row, target: before, position: "before" } : undefined;
    case "down":
      return after ? { row, target: after, position: "after" } : undefined;
  }
}

/**
 * A copy of ROWS with MOVE applied, for owners that keep the tree in plain
 * arrays (rows are copied along the changed paths only).
 */
export function applyTreeMove<T extends DataTableRecord>(
  rows: readonly T[],
  move: TreeTableMove<T>,
  childrenField = "children",
): T[] {
  const { row, target, position } = move;
  const kids = (item: T): readonly T[] | undefined => {
    const own: unknown = Reflect.get(item, childrenField);
    return Array.isArray(own) ? (own as readonly T[]) : undefined;
  };
  const withKids = (item: T, list: readonly T[]): T => ({ ...item, [childrenField]: list });
  const without = (list: readonly T[]): T[] =>
    list
      .filter((item) => item.key !== row.key)
      .map((item) => {
        const below = kids(item);
        return below ? withKids(item, without(below)) : item;
      });
  const insert = (list: readonly T[]): T[] => {
    const result: T[] = [];
    for (const item of list) {
      if (item.key === target.key && position === "before") result.push(row);
      const below = kids(item);
      if (item.key === target.key && position === "inside") {
        result.push(withKids(item, [...(below ?? []), row]));
      } else {
        result.push(below ? withKids(item, insert(below)) : item);
      }
      if (item.key === target.key && position === "after") result.push(row);
    }
    return result;
  };
  return insert(without(rows));
}

/** The value a row shows in COLUMN: its own, or (parents) its leaves' total. */
export function treeCellValue<T extends DataTableRecord>(
  row: T,
  column: DataTableColumn<T>,
  totals: ReadonlyMap<DataTableKey, Record<string, number>>,
): unknown {
  const own = totals.get(row.key);
  return own && column.key in own ? own[column.key] : cellValue(row, column);
}
