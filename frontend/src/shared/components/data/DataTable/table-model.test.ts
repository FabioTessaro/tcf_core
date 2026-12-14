import { describe, expect, it } from "vitest";

import type { DataTableColumn } from "./DataTable.types";
import { inRange, moveCell } from "./table-keys";
import {
  arrange,
  defaultLayout,
  moveColumn,
  resizeColumn,
  stepColumn,
  toggleColumn,
} from "./table-layout";
import {
  filterRows,
  groupRows,
  isActive,
  nextSort,
  pageOf,
  sortRows,
  testCondition,
  toTsv,
  valueCounts,
} from "./table-model";

interface Part {
  key: number;
  code: string;
  name: string;
  status: string;
  mass: number;
  updated: string;
}

const parts: Part[] = [
  {
    key: 1,
    code: "INL-0420",
    name: "Plenum, upper",
    status: "released",
    mass: 1.24,
    updated: "2026-12-01",
  },
  {
    key: 2,
    code: "INL-0425",
    name: "Plenum, lower",
    status: "review",
    mass: 0.98,
    updated: "2026-11-20",
  },
  {
    key: 3,
    code: "INL-0431",
    name: "Runner, left",
    status: "draft",
    mass: 0.21,
    updated: "2026-12-05",
  },
  {
    key: 4,
    code: "EXH-0112",
    name: "Manifold, 4-1",
    status: "released",
    mass: 2.86,
    updated: "2026-10-02",
  },
];

const columns: DataTableColumn<Part>[] = [
  { key: "code", label: "Part no.", type: "id", locked: true, filter: true },
  { key: "name", label: "Name", filter: true },
  { key: "status", label: "Status", type: "status", filter: true, groupable: true },
  { key: "mass", label: "Mass", type: "number", unit: "kg", filter: true, aggregate: "sum" },
  { key: "updated", label: "Updated", type: "date", filter: true, hidden: true },
];
const today = "2026-12-07";
const keys = (rows: readonly Part[]) => rows.map((row) => row.key);

describe("table model", () => {
  it("cycles a header's sort and adds columns with Shift", () => {
    expect(nextSort([], "name", false)).toEqual([{ field: "name", order: "asc" }]);
    expect(nextSort([{ field: "name", order: "asc" }], "name", false)).toEqual([
      { field: "name", order: "desc" },
    ]);
    expect(nextSort([{ field: "name", order: "desc" }], "name", false)).toEqual([]);
    expect(nextSort([{ field: "name", order: "asc" }], "mass", true)).toEqual([
      { field: "name", order: "asc" },
      { field: "mass", order: "asc" },
    ]);
    expect(
      nextSort(
        [
          { field: "name", order: "asc" },
          { field: "mass", order: "desc" },
        ],
        "mass",
        true,
      ),
    ).toEqual([{ field: "name", order: "asc" }]);
  });

  it("sorts by several columns", () => {
    const sorted = sortRows(
      parts,
      [
        { field: "status", order: "asc" },
        { field: "mass", order: "desc" },
      ],
      columns,
    );
    expect(keys(sorted)).toEqual([3, 4, 1, 2]);
  });

  it("filters by values, text, number and date conditions joined with and / or", () => {
    expect(
      keys(filterRows(parts, { status: { values: ["released", "review"] } }, columns, today)),
    ).toEqual([1, 2, 4]);
    expect(
      keys(
        filterRows(
          parts,
          { name: { conditions: [{ operator: "contains", value: "PLENUM" }] } },
          columns,
          today,
        ),
      ),
    ).toEqual([1, 2]);
    expect(
      keys(
        filterRows(
          parts,
          {
            name: {
              join: "and",
              conditions: [
                { operator: "contains", value: "plenum" },
                { operator: "notContains", value: "lower" },
              ],
            },
          },
          columns,
          today,
        ),
      ),
    ).toEqual([1]);
    expect(
      keys(
        filterRows(
          parts,
          { mass: { conditions: [{ operator: "between", value: 0.5, to: 2 }] } },
          columns,
          today,
        ),
      ),
    ).toEqual([1, 2]);
    expect(
      keys(
        filterRows(
          parts,
          {
            mass: {
              join: "or",
              conditions: [
                { operator: "lt", value: 0.5 },
                { operator: "gt", value: 2 },
              ],
            },
          },
          columns,
          today,
        ),
      ),
    ).toEqual([3, 4]);
    expect(
      keys(
        filterRows(
          parts,
          { updated: { conditions: [{ operator: "lastDays", value: 7 }] } },
          columns,
          today,
        ),
      ),
    ).toEqual([1, 3]);
    expect(
      keys(
        filterRows(
          parts,
          { updated: { conditions: [{ operator: "before", value: "2026-11-01" }] } },
          columns,
          today,
        ),
      ),
    ).toEqual([4]);
    expect(testCondition("", { operator: "empty" }, "text", today)).toBe(true);
    expect(isActive({ conditions: [{ operator: "contains", value: "" }] })).toBe(false);
  });

  it("lowercases text in the portal's language, not the browser's", () => {
    const has = (value: string, target: string, locale: string) =>
      testCondition(value, { operator: "contains", value: target }, "text", today, locale);
    // English: "INLET" contains "inlet"; Turkish: "I" lowercases to "ı".
    expect(has("INLET", "inlet", "en")).toBe(true);
    expect(has("INLET", "ınlet", "tr")).toBe(true);
    expect(has("INLET", "inlet", "tr")).toBe(false);
  });

  it("counts values, groups with totals and pages", () => {
    expect(valueCounts(parts, columns[2] as DataTableColumn<Part>)).toEqual([
      { value: "released", count: 2 },
      { value: "review", count: 1 },
      { value: "draft", count: 1 },
    ]);
    const groups = groupRows(parts, columns[2] as DataTableColumn<Part>, columns);
    expect(groups.map((group) => [group.key, group.rows.length])).toEqual([
      ["released", 2],
      ["review", 1],
      ["draft", 1],
    ]);
    expect(groups[0]?.totals.mass).toBeCloseTo(4.1);
    expect(keys(pageOf(parts, 2, 3, false))).toEqual([4]);
    expect(keys(pageOf(parts, 2, 3, true))).toEqual([1, 2, 3, 4]);
  });

  it("copies cells as tab-separated lines", () => {
    expect(
      toTsv([
        ["INL-0420", "1.24"],
        ["a\tb", "c\nd"],
      ]),
    ).toBe("INL-0420\t1.24\na b\tc d");
  });
});

describe("column layout", () => {
  it("orders, hides, moves and resizes; locked columns stay first and shown", () => {
    let layout = defaultLayout(columns);
    expect(arrange(columns, layout).shown.map((column) => column.key)).toEqual([
      "code",
      "name",
      "status",
      "mass",
    ]);
    layout = moveColumn(layout, columns as never, "mass", "name", "before");
    expect(arrange(columns, layout).shown.map((column) => column.key)).toEqual([
      "code",
      "mass",
      "name",
      "status",
    ]);
    expect(
      moveColumn(layout, columns as never, "status", "code", "before").order.indexOf("status"),
    ).toBe(1);
    layout = stepColumn(layout, columns as never, "mass", 1);
    expect(arrange(columns, layout).shown.map((column) => column.key)).toEqual([
      "code",
      "name",
      "mass",
      "status",
    ]);
    layout = toggleColumn(layout, "updated", true);
    layout = toggleColumn(layout, "code", false);
    expect(arrange(columns, layout).shown.map((column) => column.key)).toContain("code");
    expect(arrange(columns, layout).shown.map((column) => column.key)).toContain("updated");
    layout = resizeColumn(layout, columns[1] as never, 20);
    expect(layout.widths.name).toBe(64);
  });
});

describe("grid keys", () => {
  it("moves within bounds and tests ranges", () => {
    expect(moveCell({ row: 0, col: 0 }, "ArrowUp", 5, 3, false)).toEqual({ row: 0, col: 0 });
    expect(moveCell({ row: 2, col: 1 }, "End", 5, 3, false)).toEqual({ row: 2, col: 2 });
    expect(moveCell({ row: 2, col: 1 }, "End", 5, 3, true)).toEqual({ row: 4, col: 2 });
    expect(moveCell({ row: 2, col: 1 }, "PageDown", 5, 3, false)).toEqual({ row: 4, col: 1 });
    expect(moveCell({ row: 2, col: 1 }, "x", 5, 3, false)).toBeUndefined();
    expect(inRange({ row: 1, col: 1 }, { row: 2, col: 0 }, { row: 0, col: 2 })).toBe(true);
  });
});
