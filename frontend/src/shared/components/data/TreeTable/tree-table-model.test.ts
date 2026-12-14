import { describe, expect, it } from "vitest";

import type { DataTableColumn } from "../DataTable";

import {
  applyTreeMove,
  canMoveTo,
  canOpen,
  cascadeSelect,
  cascadeStates,
  childrenIn,
  depthOf,
  flattenTree,
  matchTree,
  parentTotals,
  structureMove,
  treeTotals,
} from "./tree-table-model";

interface Item {
  key: string;
  name: string;
  mass?: number;
  children?: Item[];
  hasChildren?: boolean;
}

const tree: Item[] = [
  {
    key: "a",
    name: "Intake",
    children: [
      {
        key: "a1",
        name: "Plenum",
        children: [
          { key: "a1x", name: "INL-0420", mass: 1.24 },
          { key: "a1y", name: "INL-0425", mass: 0.98 },
        ],
      },
      { key: "a2", name: "Runner", mass: 0.84 },
    ],
  },
  { key: "b", name: "Exhaust", children: [{ key: "b1", name: "EXH-0425", mass: 0.31 }] },
  { key: "c", name: "Cooling", hasChildren: true },
];

const children = childrenIn<Item>("children", new Map());
const mass: DataTableColumn<Item> = { key: "mass", label: "Mass", aggregate: "sum" };
const keys = (rows: readonly { row: Item }[]) => rows.map((entry) => entry.row.key);

describe("tree table model (10.09)", () => {
  it("flattens the open rows with level, set size and place", () => {
    const rows = flattenTree(tree, { children, isOpen: (row) => row.key === "a" });
    expect(keys(rows)).toEqual(["a", "a1", "a2", "b", "c"]);
    const plenum = rows[1];
    expect(plenum).toMatchObject({ level: 2, setsize: 2, posinset: 1, expandable: true });
    expect(plenum?.expanded).toBe(false);
    // hasChildren without children: a lazy parent.
    expect(rows.at(-1)?.expandable).toBe(true);
    expect(canOpen(tree[2] as Item, children)).toBe(true);
    expect(depthOf(tree, children)).toBe(3);
  });

  it("sorts siblings among themselves (10.09.2)", () => {
    const rows = flattenTree(tree, {
      children,
      isOpen: () => true,
      order: (siblings) => [...siblings].reverse(),
    });
    expect(keys(rows)).toEqual(["c", "b", "b1", "a", "a2", "a1", "a1y", "a1x"]);
  });

  it("keeps the path to each match, open and marked", () => {
    const found = matchTree(tree, children, (row) => row.name.includes("0425"));
    expect([...found.matches]).toEqual(["a1y", "b1"]);
    expect([...found.path].sort()).toEqual(["a", "a1", "b"]);
    const rows = flattenTree(tree, {
      children,
      isOpen: () => false,
      shown: found.shown,
      pathOnly: found.path,
    });
    expect(keys(rows)).toEqual(["a", "a1", "a1y", "b", "b1"]);
    expect(rows.filter((row) => row.pathOnly)).toHaveLength(3);
  });

  it("sums each parent's leaves, and the totals row every leaf", () => {
    const totals = parentTotals(tree, children, [mass]);
    expect(totals.get("a1")?.mass).toBeCloseTo(2.22);
    expect(totals.get("a")?.mass).toBeCloseTo(3.06);
    expect(totals.has("a2")).toBe(false);
    expect(treeTotals(tree, children, [mass]).mass).toBeCloseTo(3.37);
  });

  it("cascades selection down and sums it up (mixed parents)", () => {
    const selected = new Set(
      cascadeSelect(tree, new Set(), tree[0]?.children?.[0] as Item, children),
    );
    expect([...selected].sort()).toEqual(["a1", "a1x", "a1y"]);
    const states = cascadeStates(tree, selected, children);
    expect(states.get("a1")).toBe("checked");
    expect(states.get("a")).toBe("mixed");
    expect(states.get("b")).toBe("unchecked");
  });

  it("turns structure actions into moves, never into a row's own subtree", () => {
    const runner = tree[0]?.children?.[1] as Item;
    const plenum = tree[0]?.children?.[0] as Item;
    expect(structureMove(tree, runner, "indent", children)).toMatchObject({
      target: { key: "a1" },
      position: "inside",
    });
    expect(structureMove(tree, plenum, "indent", children)).toBeUndefined();
    expect(structureMove(tree, plenum, "outdent", children)).toMatchObject({
      target: { key: "a" },
      position: "after",
    });
    expect(structureMove(tree, tree[0] as Item, "outdent", children)).toBeUndefined();
    expect(structureMove(tree, runner, "up", children)?.position).toBe("before");
    expect(canMoveTo(tree[0] as Item, plenum, children)).toBe(false);
    expect(canMoveTo(plenum, tree[1] as Item, children)).toBe(true);
  });

  it("applies a move to plain arrays", () => {
    const runner = tree[0]?.children?.[1] as Item;
    const moved = applyTreeMove(tree, { row: runner, target: tree[1] as Item, position: "inside" });
    expect(moved[0]?.children?.map((item) => item.key)).toEqual(["a1"]);
    expect(moved[1]?.children?.map((item) => item.key)).toEqual(["b1", "a2"]);
    const before = applyTreeMove(tree, {
      row: tree[2] as Item,
      target: tree[0] as Item,
      position: "before",
    });
    expect(before.map((item) => item.key)).toEqual(["c", "a", "b"]);
    // The original is untouched.
    expect(tree[0]?.children).toHaveLength(2);
  });
});
