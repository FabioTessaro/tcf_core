import { describe, expect, it } from "vitest";

import {
  applyMove,
  canMove,
  checkStates,
  filterTree,
  toggleCascade,
  topChecked,
  visibleRows,
} from "./tree-model";
import type { TreeNode } from "./Tree.types";

const tree: TreeNode[] = [
  {
    key: "intake",
    label: "Intake",
    children: [
      {
        key: "plenum",
        label: "Plenum",
        children: [
          { key: "0420", label: "INL-0420" },
          { key: "0425", label: "INL-0425" },
        ],
      },
      { key: "runners", label: "Runners", children: [{ key: "0431", label: "INL-0431" }] },
    ],
  },
  { key: "exhaust", label: "Exhaust", leaf: false },
];
const children = (node: TreeNode) => node.children;

describe("tree model (10.08)", () => {
  it("visible rows: open parents show their children, with level and set position", () => {
    const rows = visibleRows(tree, { children, expanded: new Set(["intake"]) });
    expect(rows.map((row) => [row.node.key, row.level, row.posinset, row.setsize])).toEqual([
      ["intake", 1, 1, 2],
      ["plenum", 2, 1, 2],
      ["runners", 2, 2, 2],
      ["exhaust", 1, 2, 2],
    ]);
    // A lazy parent (leaf false, no children yet) can open.
    expect(rows.at(-1)?.expandable).toBe(true);
    expect(rows.at(1)?.expanded).toBe(false);
  });

  it("filter: matches keep their ancestors, open", () => {
    const filter = filterTree(tree, "0425", children);
    expect([...filter.matches]).toEqual(["0425"]);
    expect([...filter.path].sort()).toEqual(["intake", "plenum"]);
    const rows = visibleRows(tree, {
      children,
      expanded: new Set(),
      shown: filter.shown,
      pathOnly: filter.path,
    });
    expect(rows.map((row) => row.node.key)).toEqual(["intake", "plenum", "0425"]);
    expect(rows.at(0)?.pathOnly).toBe(true);
  });

  it("checkboxes cascade down and sum up; a partly checked parent is mixed", () => {
    let checked = toggleCascade(tree, new Set(), tree[0]?.children?.[0] as TreeNode, children);
    expect(checked.sort()).toEqual(["0420", "0425", "plenum"]);
    const states = checkStates(tree, new Set(checked), children);
    expect(states.get("intake")).toBe("mixed");
    checked = toggleCascade(tree, new Set(checked), { key: "0431", label: "" }, children);
    expect(checkStates(tree, new Set(checked), children).get("intake")).toBe("checked");
    // The display names the highest fully checked node.
    expect(topChecked(tree, new Set(checked), children).map((node) => node.key)).toEqual([
      "intake",
    ]);
    checked = toggleCascade(tree, new Set(checked), { key: "0420", label: "" }, children);
    expect(checkStates(tree, new Set(checked), children).get("plenum")).toBe("mixed");
  });

  it("moves: never into itself; applyMove copies the changed paths", () => {
    const intake = tree[0] as TreeNode;
    const plenum = intake.children?.[0] as TreeNode;
    expect(canMove(intake, plenum, children)).toBe(false);
    const moved = applyMove(tree, {
      node: plenum,
      target: tree[1] as TreeNode,
      position: "inside",
    });
    expect(moved[0]?.children?.map((node) => node.key)).toEqual(["runners"]);
    expect(moved[1]?.children?.map((node) => node.key)).toEqual(["plenum"]);
    const before = applyMove(tree, {
      node: tree[1] as TreeNode,
      target: intake,
      position: "before",
    });
    expect(before.map((node) => node.key)).toEqual(["exhaust", "intake"]);
  });
});
