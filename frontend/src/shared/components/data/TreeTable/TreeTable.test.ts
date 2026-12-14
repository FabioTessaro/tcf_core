import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { resetAnnouncer } from "@shared/composables";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import type { DataTableColumn } from "../DataTable";

import TreeTable from "./TreeTable.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.useRealTimers();
  resetAnnouncer();
  localStorage.clear();
  document.body.innerHTML = "";
});

interface Item {
  key: string;
  name: string;
  mass?: number;
  children?: Item[];
  hasChildren?: boolean;
}

const rows: Item[] = [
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
];

const columns: DataTableColumn<Item>[] = [
  { key: "name", label: "Assembly", sortable: true, filter: "text" },
  { key: "mass", label: "Mass", type: "number", decimals: 2, aggregate: "sum", sortable: true },
];

/** The table for items (the generic, instantiated: mount cannot infer it). */
const ItemTable = TreeTable as typeof TreeTable<Item>;

const base = { rows, columns, label: "Assemblies", mobileWhen: "never" as const };
const shown = (wrapper: ReturnType<typeof render>) =>
  wrapper.findAll("tbody tr.data-table-row").map((row) => row.attributes("data-key"));

describe("TreeTable (10.09)", () => {
  it("is a treegrid whose rows carry their level, size, place and state; passes axe", async () => {
    const wrapper = render(ItemTable, { props: base, attachTo: document.body });
    expect(wrapper.get("table").attributes("role")).toBe("treegrid");
    expect(shown(wrapper)).toEqual(["a", "b"]);
    const first = wrapper.get("tr[data-key='a']");
    expect(first.attributes()).toMatchObject({
      "aria-level": "1",
      "aria-setsize": "2",
      "aria-posinset": "1",
      "aria-expanded": "false",
    });
    // Parents sum their leaves.
    expect(first.get("[data-column='mass']").text()).toBe("3.06");
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("opens with the toggle, → and *; ← closes, then moves to the parent", async () => {
    const wrapper = render(ItemTable, { props: base, attachTo: document.body });
    await wrapper.get("tr[data-key='a'] .data-table-tree-toggle").trigger("click");
    expect(shown(wrapper)).toEqual(["a", "a1", "a2", "b"]);
    expect(wrapper.emitted("update:expandedRows")?.at(-1)).toEqual([["a"]]);

    const cell = (key: string) => wrapper.get(`tr[data-key='${key}'] [data-column='name']`);
    (cell("a1").element as HTMLElement).focus();
    await cell("a1").trigger("pointerdown");
    await cell("a1").trigger("keydown", { key: "ArrowRight" });
    expect(shown(wrapper)).toContain("a1x");
    await cell("a1").trigger("keydown", { key: "ArrowLeft" });
    expect(shown(wrapper)).not.toContain("a1x");
    await cell("a1").trigger("keydown", { key: "ArrowLeft" });
    await flushPromises();
    expect(document.activeElement).toBe(cell("a").element);

    await cell("a").trigger("keydown", { key: "*" });
    expect(shown(wrapper)).toContain("b1");
  });

  it("filters keeping the path (muted), or matches only with the path below", async () => {
    const filters = { name: { conditions: [{ operator: "contains" as const, value: "0425" }] } };
    const wrapper = render(ItemTable, { props: { ...base, filters } });
    expect(shown(wrapper)).toEqual(["a", "a1", "a1y", "b", "b1"]);
    expect(wrapper.findAll("tr[data-path-only]")).toHaveLength(3);
    expect(wrapper.get(".data-table-chips").text()).toContain(
      tk("common.dataTable.matchCount", { count: 2, total: 7 }),
    );

    await wrapper.setProps({ filterMode: "matches" });
    expect(shown(wrapper)).toEqual(["a1y", "b1"]);
    expect(wrapper.get("tr[data-key='a1y'] .data-table-tree-path").text()).toBe("Intake › Plenum");
  });

  it("sorts siblings among themselves", async () => {
    const wrapper = render(ItemTable, {
      props: { ...base, openLevel: 3, sort: [{ field: "mass", order: "desc" as const }] },
    });
    expect(shown(wrapper)).toEqual(["a", "a1", "a1x", "a1y", "a2", "b", "b1"]);
  });

  it("cascades selection: a parent selects its rows; a partly selected parent is mixed", async () => {
    const wrapper = render(ItemTable, {
      props: { ...base, openLevel: 3, selectionMode: "multiple" as const, cascade: true },
    });
    await wrapper.get("tr[data-key='a1'] input[type='checkbox']").setValue(true);
    expect(wrapper.emitted("update:selection")?.at(-1)?.[0]).toEqual(["a1", "a1x", "a1y"]);
    const intake = wrapper.get("tr[data-key='a'] input[type='checkbox']")
      .element as HTMLInputElement;
    expect(intake.indeterminate).toBe(true);
  });

  it("pages count roots", () => {
    const wrapper = render(ItemTable, { props: { ...base, openLevel: 3, rowsPerPage: 1 } });
    expect(shown(wrapper)).toEqual(["a", "a1", "a1x", "a1y", "a2"]);
  });

  it("emits structure changes as moves: Alt + ↑ ↓ among siblings", async () => {
    const wrapper = render(ItemTable, {
      props: { ...base, openLevel: 2, structure: true },
      attachTo: document.body,
    });
    const runner = wrapper.get("tr[data-key='a2'] [data-column='name']");
    (runner.element as HTMLElement).focus();
    await runner.trigger("pointerdown");
    await runner.trigger("keydown", { key: "ArrowUp", altKey: true });
    expect(wrapper.emitted("move")?.[0]?.[0]).toMatchObject({
      row: { key: "a2" },
      target: { key: "a1" },
      position: "before",
    });
    await runner.trigger("keydown", { key: "ArrowDown", altKey: true });
    expect(wrapper.emitted("move")).toHaveLength(1);
  });

  it("loads children on opening a lazy parent, with a spinner meanwhile", async () => {
    const lazy: Item[] = [{ key: "c", name: "Cooling", hasChildren: true }];
    const wrapper = render(ItemTable, { props: { ...base, rows: lazy } });
    await wrapper.get("tr[data-key='c'] .data-table-tree-toggle").trigger("click");
    const [row, done] = wrapper.emitted("load-children")?.[0] as [Item, (rows?: Item[]) => void];
    expect(row.key).toBe("c");
    expect(wrapper.find("tr[data-key='c'] .data-table-tree-toggle .spinner").exists()).toBe(true);
    done([{ key: "c1", name: "COO-0101", mass: 0.42 }]);
    await flushPromises();
    expect(shown(wrapper)).toEqual(["c", "c1"]);
  });

  it("a totals row sums every leaf", () => {
    const wrapper = render(ItemTable, { props: { ...base, totalRow: true } });
    const total = wrapper.get("tfoot .tree-table-total");
    expect(total.text()).toContain(tk("common.treeTable.total", { count: 2, label: "assemblies" }));
    expect(total.text()).toContain("3.37");
  });

  it("phones: drills down a level, with the path as a breadcrumb", async () => {
    const wrapper = render(ItemTable, { props: { ...base, mobileWhen: "always" as const } });
    const items = () => wrapper.findAll(".tree-table-drill-title").map((item) => item.text());
    expect(items()).toEqual(["Intake", "Exhaust"]);
    await wrapper.get(".tree-table-drill-row").trigger("click");
    expect(items()).toEqual(["Plenum", "Runner"]);
    expect(wrapper.get("nav.tree-table-crumbs [aria-current]").text()).toBe("Intake");
    await wrapper.findAll(".tree-table-drill-row")[1]?.trigger("click");
    expect(wrapper.emitted("row-click")?.[0]?.[0]).toMatchObject({ key: "a2" });
    await wrapper.get("nav.tree-table-crumbs .tree-table-crumb").trigger("click");
    expect(items()).toEqual(["Intake", "Exhaust"]);
  });
});
