// The organisation chart's tree (10.04): walking it, counting what a
// collapsed node hides, and the rows of the phone's indented list. Pure,
// so it is tested on its own. CHILDREN gives a node's children, loaded ones
// included (lazy levels come from the chart's own store).
import type { OrgNode } from "./OrgChart.types";

export type Key = OrgNode["key"];
export type ChildrenOf = (node: OrgNode) => readonly OrgNode[] | undefined;

/** Has (or may have, when not loaded) children. */
export function hasChildren(node: OrgNode, children: ChildrenOf): boolean {
  return node.leaf === false || !!children(node)?.length;
}

/**
 * People under NODE: its count, or the people among its loaded descendants.
 * A child with a count stands for that many (a team of 6); otherwise a
 * person child is one, plus the people under it (teams and labels add none
 * of their own).
 */
export function hiddenCount(node: OrgNode, children: ChildrenOf): number {
  if (node.count !== undefined) return node.count;
  let total = 0;
  for (const child of children(node) ?? []) {
    total +=
      child.count ?? Number((child.kind ?? "person") === "person") + hiddenCount(child, children);
  }
  return total;
}

/** Every loaded node with children: the default open set. */
export function openable(nodes: readonly OrgNode[], children: ChildrenOf): Key[] {
  const keys: Key[] = [];
  const visit = (list: readonly OrgNode[]) => {
    for (const node of list) {
      const kids = children(node);
      if (kids?.length) {
        keys.push(node.key);
        visit(kids);
      }
    }
  };
  visit(nodes);
  return keys;
}

export interface OrgPlace {
  node: OrgNode;
  parent: OrgNode | undefined;
  siblings: readonly OrgNode[];
  index: number;
  level: number;
}

/** Where KEY sits: its parent, siblings and level (1 for a root). */
export function locate(
  nodes: readonly OrgNode[],
  key: Key,
  children: ChildrenOf,
): OrgPlace | undefined {
  const search = (
    list: readonly OrgNode[],
    parent: OrgNode | undefined,
    level: number,
  ): OrgPlace | undefined => {
    for (const [index, node] of list.entries()) {
      if (node.key === key) return { node, parent, siblings: list, index, level };
      const found = search(children(node) ?? [], node, level + 1);
      if (found) return found;
    }
    return undefined;
  };
  return search(nodes, undefined, 1);
}

export interface OrgRow {
  node: OrgNode;
  level: number;
  setsize: number;
  posinset: number;
  parent: OrgNode | undefined;
}

/** The phone's indented list: open nodes' children under them. */
export function visibleRows(
  nodes: readonly OrgNode[],
  open: ReadonlySet<Key>,
  children: ChildrenOf,
): OrgRow[] {
  const rows: OrgRow[] = [];
  const visit = (list: readonly OrgNode[], level: number, parent: OrgNode | undefined) => {
    list.forEach((node, index) => {
      rows.push({ node, level, setsize: list.length, posinset: index + 1, parent });
      if (open.has(node.key)) visit(children(node) ?? [], level + 1, node);
    });
  };
  visit(nodes, 1, undefined);
  return rows;
}

/** The zoom after a step in or out (25–200 %, steps of 25). */
export function stepZoom(zoom: number, direction: 1 | -1): number {
  const next = (Math.round(zoom * 4) + direction) / 4;
  return clampZoom(next);
}

export function clampZoom(zoom: number): number {
  return Math.min(2, Math.max(0.25, zoom));
}
