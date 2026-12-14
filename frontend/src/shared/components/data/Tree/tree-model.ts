// The tree model (10.08, 05.21, 10.09): pure functions over a hierarchy of
// nodes, shared by the tree, the tree select and the tree table. The visible
// rows are a flat list (each with its level, set size and position), so a
// tree can be drawn by the virtual scroller and driven by
// aria-activedescendant; checkbox selection cascades down and sums up.
import type { DropPosition } from "@shared/composables";

import type { TreeKey, TreeNode } from "./Tree.types";

/** Children of a node: its own, or those loaded on demand (lazy). */
export type ChildrenOf<N extends TreeNode> = (node: N) => readonly N[] | undefined;

/** A node that can open: it has children, or (lazy) may have some not loaded yet. */
export function isExpandable<N extends TreeNode>(node: N, children: ChildrenOf<N>): boolean {
  const own = children(node);
  if (own) return own.length > 0;
  return node.leaf === false;
}

export interface TreeRow<N extends TreeNode = TreeNode> {
  node: N;
  /** 1 for roots. */
  level: number;
  parent: N | undefined;
  /** Siblings, this one included, and its 1-based place among them. */
  setsize: number;
  posinset: number;
  expandable: boolean;
  expanded: boolean;
  /** Filtering: shown only as the path to a match (muted). */
  pathOnly: boolean;
  /** Ancestors from the root, for subtitles and breadcrumbs. */
  ancestors: readonly N[];
}

export interface VisibleRowsOptions<N extends TreeNode> {
  children: ChildrenOf<N>;
  expanded: ReadonlySet<TreeKey>;
  /** Only these nodes show (a filter's matches and their ancestors). */
  shown?: ReadonlySet<TreeKey>;
  /** Nodes kept as the path to a match. */
  pathOnly?: ReadonlySet<TreeKey>;
}

/** The rows on screen, top to bottom: every node whose ancestors are all open. */
export function visibleRows<N extends TreeNode>(
  roots: readonly N[],
  options: VisibleRowsOptions<N>,
): TreeRow<N>[] {
  const rows: TreeRow<N>[] = [];
  const walk = (nodes: readonly N[], level: number, ancestors: readonly N[]) => {
    const siblings = options.shown ? nodes.filter((node) => options.shown?.has(node.key)) : nodes;
    siblings.forEach((node, index) => {
      const expandable = isExpandable(node, options.children);
      // While filtering, the path to every match is open.
      const expanded =
        expandable && (options.expanded.has(node.key) || Boolean(options.pathOnly?.has(node.key)));
      rows.push({
        node,
        level,
        parent: ancestors.at(-1),
        setsize: siblings.length,
        posinset: index + 1,
        expandable,
        expanded,
        pathOnly: Boolean(options.pathOnly?.has(node.key)),
        ancestors,
      });
      const below = options.children(node);
      if (expanded && below) walk(below, level + 1, [...ancestors, node]);
    });
  };
  walk(roots, 1, []);
  return rows;
}

/** Every node, depth first, with its ancestors. */
export function* walkTree<N extends TreeNode>(
  roots: readonly N[],
  children: ChildrenOf<N>,
  ancestors: readonly N[] = [],
): Generator<{ node: N; ancestors: readonly N[] }> {
  for (const node of roots) {
    yield { node, ancestors };
    const below = children(node);
    if (below) yield* walkTree(below, children, [...ancestors, node]);
  }
}

export function findNode<N extends TreeNode>(
  roots: readonly N[],
  key: TreeKey,
  children: ChildrenOf<N>,
): { node: N; ancestors: readonly N[] } | undefined {
  for (const entry of walkTree(roots, children)) if (entry.node.key === key) return entry;
  return undefined;
}

/** Every node below NODE (loaded ones). */
export function descendants<N extends TreeNode>(node: N, children: ChildrenOf<N>): N[] {
  const below = children(node);
  if (!below) return [];
  return below.flatMap((child) => [child, ...descendants(child, children)]);
}

export interface TreeFilter {
  /** The nodes that match. */
  matches: Set<TreeKey>;
  /** Ancestors of matches that do not match themselves: kept, muted and open. */
  path: Set<TreeKey>;
  /** Matches and their paths: everything that shows. */
  shown: Set<TreeKey>;
}

/** Filter by label (case-insensitive, contained): matches keep their ancestors, open. */
export function filterTree<N extends TreeNode>(
  roots: readonly N[],
  query: string,
  children: ChildrenOf<N>,
  test: (node: N, query: string) => boolean = (node, text) =>
    node.label.toLowerCase().includes(text),
): TreeFilter {
  const text = query.trim().toLowerCase();
  const matches = new Set<TreeKey>();
  const path = new Set<TreeKey>();
  for (const { node, ancestors } of walkTree(roots, children)) {
    if (!test(node, text)) continue;
    matches.add(node.key);
    for (const ancestor of ancestors) path.add(ancestor.key);
  }
  for (const key of matches) path.delete(key);
  return { matches, path, shown: new Set([...matches, ...path]) };
}

// --- Checkbox selection: cascades down, sums up ---------------------------------------

export type CheckState = "checked" | "mixed" | "unchecked";

/**
 * The state of every node from the checked keys: a parent is checked when
 * all its enabled children are, mixed when some are (or some of theirs).
 * Nodes whose children are not loaded keep their own state.
 */
export function checkStates<N extends TreeNode>(
  roots: readonly N[],
  checked: ReadonlySet<TreeKey>,
  children: ChildrenOf<N>,
): Map<TreeKey, CheckState> {
  const states = new Map<TreeKey, CheckState>();
  const visit = (node: N): CheckState => {
    const below = (children(node) ?? []).filter((child) => !child.disabled);
    let state: CheckState;
    if (!below.length) {
      state = checked.has(node.key) ? "checked" : "unchecked";
      // Disabled children still report (they are not changed by the cascade).
      for (const child of children(node) ?? []) visit(child);
    } else {
      const childStates = below.map(visit);
      for (const child of children(node) ?? []) if (child.disabled) visit(child);
      if (childStates.every((value) => value === "checked")) state = "checked";
      else if (childStates.every((value) => value === "unchecked")) state = "unchecked";
      else state = "mixed";
    }
    states.set(node.key, state);
    return state;
  };
  roots.forEach(visit);
  return states;
}

/**
 * Toggle NODE in a cascading selection: it and its enabled descendants all
 * take the new state, and the ancestors are recomputed. Returns the checked
 * keys (parents included when fully checked).
 */
export function toggleCascade<N extends TreeNode>(
  roots: readonly N[],
  checked: ReadonlySet<TreeKey>,
  node: N,
  children: ChildrenOf<N>,
): TreeKey[] {
  const before = checkStates(roots, checked, children);
  const on = before.get(node.key) !== "checked";
  const next = new Set(checked);
  for (const item of [node, ...descendants(node, children).filter((child) => !child.disabled)]) {
    if (on) next.add(item.key);
    else next.delete(item.key);
  }
  return normalizeChecked(roots, next, children);
}

/** The checked keys made consistent: parents follow their children. */
export function normalizeChecked<N extends TreeNode>(
  roots: readonly N[],
  checked: ReadonlySet<TreeKey>,
  children: ChildrenOf<N>,
): TreeKey[] {
  const states = checkStates(roots, checked, children);
  const keys: TreeKey[] = [];
  for (const { node } of walkTree(roots, children)) {
    if (states.get(node.key) === "checked") keys.push(node.key);
  }
  return keys;
}

/** The highest fully checked nodes: a checked parent stands for its children (05.21). */
export function topChecked<N extends TreeNode>(
  roots: readonly N[],
  checked: ReadonlySet<TreeKey>,
  children: ChildrenOf<N>,
): N[] {
  const states = checkStates(roots, checked, children);
  const result: N[] = [];
  const visit = (nodes: readonly N[]) => {
    for (const node of nodes) {
      if (states.get(node.key) === "checked") result.push(node);
      else visit(children(node) ?? []);
    }
  };
  visit(roots);
  return result;
}

// --- Structure changes ----------------------------------------------------------------

export interface TreeMove<N extends TreeNode = TreeNode> {
  node: N;
  target: N;
  position: DropPosition;
}

/** False when TARGET is NODE or one of its descendants: a node cannot move into itself. */
export function canMove<N extends TreeNode>(node: N, target: N, children: ChildrenOf<N>): boolean {
  if (node.key === target.key) return false;
  return !descendants(node, children).some((child) => child.key === target.key);
}

/**
 * A copy of ROOTS with NODE moved (for apps that keep the tree in a plain
 * array; nodes are copied along the changed paths only).
 */
export function applyMove<N extends TreeNode>(roots: readonly N[], move: TreeMove<N>): N[] {
  const { node, target, position } = move;
  const without = (nodes: readonly N[]): N[] =>
    nodes
      .filter((item) => item.key !== node.key)
      .map((item) =>
        item.children ? { ...item, children: without(item.children as readonly N[]) } : item,
      );
  const insert = (nodes: readonly N[]): N[] => {
    const result: N[] = [];
    for (const item of nodes) {
      if (item.key === target.key && position === "before") result.push(node);
      if (item.key === target.key && position === "inside") {
        result.push({ ...item, children: [...((item.children as readonly N[]) ?? []), node] });
      } else if (item.children) {
        result.push({ ...item, children: insert(item.children as readonly N[]) });
      } else {
        result.push(item);
      }
      if (item.key === target.key && position === "after") result.push(node);
    }
    return result;
  };
  return insert(without(roots));
}
