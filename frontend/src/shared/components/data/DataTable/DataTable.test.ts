import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { resetAnnouncer } from "@shared/composables";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import type { DataTableColumn, DataTableQuery } from "./DataTable.types";
import DataTable from "./DataTable.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.useRealTimers();
  resetAnnouncer();
  localStorage.clear();
  document.body.innerHTML = "";
});

interface Part {
  key: number;
  code: string;
  name: string;
  status: string;
  mass: number;
}

const parts: Part[] = Array.from({ length: 30 }, (_, index) => ({
  key: index + 1,
  code: `INL-${String(index + 1).padStart(3, "0")}`,
  name: `Part ${index + 1}`,
  status: ["released", "review", "draft"][index % 3] ?? "draft",
  mass: (index * 7) % 30,
}));

const columns: DataTableColumn<Part>[] = [
  { key: "code", label: "Part no.", type: "id", sortable: true },
  { key: "name", label: "Name", sortable: true, filter: "text" },
  { key: "status", label: "Status", filter: "values" },
  { key: "mass", label: "Mass", unit: "kg", type: "number", sortable: true, filter: "number" },
];

/** The table for parts (the generic, instantiated: mount cannot infer it). */
const PartTable = DataTable as typeof DataTable<Part>;

const base = { rows: parts, columns, label: "Parts", cards: "never" as const };
const codes = (wrapper: ReturnType<typeof render>) =>
  wrapper.findAll("tbody tr.data-table-row").map((row) => row.find("[data-column='code']").text());

describe("DataTable (10.01)", () => {
  it("is a captioned table with column headers, paged at 20, and passes axe", async () => {
    const wrapper = render(PartTable, { props: base, attachTo: document.body });
    const table = wrapper.get("table");
    expect(table.attributes("role")).toBeUndefined();
    expect(wrapper.get("caption").text()).toBe("Parts");
    expect(wrapper.findAll("thead th[scope='col']")).toHaveLength(4);
    expect(codes(wrapper)).toHaveLength(20);
    // The unit is in the header's name, in parentheses for screen readers.
    expect(wrapper.get("th[data-column='mass']").text()).toContain("(kg)");
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("sorts on a header click (asc → desc → off), sets aria-sort and announces it", async () => {
    const wrapper = render(PartTable, { props: base });
    const header = () => wrapper.get("th[data-column='mass']");
    await header().get("button.data-table-sort").trigger("click");
    expect(header().attributes("aria-sort")).toBe(tk("common.dataTable.ascending"));
    const masses = wrapper
      .findAll("[data-column='mass']")
      .slice(1)
      .map((cell) => Number(cell.text()));
    expect([...masses].sort((a, b) => a - b)).toEqual(masses);
    await header().get("button.data-table-sort").trigger("click");
    expect(header().attributes("aria-sort")).toBe(tk("common.dataTable.descending"));
    await header().get("button.data-table-sort").trigger("click");
    expect(header().attributes("aria-sort")).toBeUndefined();
    expect(wrapper.emitted("update:sort")).toHaveLength(3);
  });

  it("filters from the filter row and shows a chip with the match count", async () => {
    vi.useFakeTimers();
    const wrapper = render(PartTable, { props: { ...base, filterRow: true } });
    await wrapper.get(".data-table-filter-row input").setValue("Part 1");
    vi.advanceTimersByTime(300);
    await flushPromises();
    // Part 1 and 10–19.
    expect(codes(wrapper)).toHaveLength(11);
    expect(wrapper.get(".data-table-chips").text()).toContain(
      tk("common.dataTable.chip", { column: "Name", value: "Contains Part 1" }),
    );
    expect(wrapper.get(".data-table-chips-count").text()).toContain("11");
    await wrapper.get(".data-table-chips-clear").trigger("click");
    expect(codes(wrapper)).toHaveLength(20);
    vi.useRealTimers();
  });

  it("selects rows: checkboxes, Shift ranges, the page checkbox and the selection bar", async () => {
    const wrapper = render(PartTable, { props: { ...base, selectionMode: "multiple" } });
    const rows = () => wrapper.findAll("tbody tr.data-table-row");
    await rows()[0]?.get("td[data-column='name']").trigger("click");
    await rows()[3]?.get("td[data-column='name']").trigger("click", { shiftKey: true });
    expect(wrapper.emitted("update:selection")?.at(-1)?.[0]).toEqual([1, 2, 3, 4]);
    expect(wrapper.get(".data-table-selection").text()).toContain(
      tk("common.dataTable.selected", { count: 4 }),
    );
    expect(rows()[2]?.attributes("data-selected")).toBe("true");
    // The header checkbox is mixed, then selects the page; "All 30" selects the rest.
    expect(
      (wrapper.get("thead input[type='checkbox']").element as HTMLInputElement).indeterminate,
    ).toBe(true);
    await wrapper.get(".data-table-selection-all").trigger("click");
    expect(wrapper.emitted("update:selection")?.at(-1)?.[0]).toHaveLength(30);
  });

  it("becomes a grid with cell editing: arrows move, Enter edits, invalid values stay open", async () => {
    const wrapper = render(PartTable, {
      props: {
        ...base,
        rows: parts.slice(0, 3),
        editMode: "cell",
        columns: columns.map((column) =>
          column.key === "name"
            ? {
                ...column,
                editable: true,
                validate: (value: unknown) => (value ? undefined : "Required"),
              }
            : column,
        ),
      },
      attachTo: document.body,
    });
    expect(wrapper.get("table").attributes("role")).toBe("grid");
    const first = wrapper.get("td[data-column='code']");
    expect(first.attributes("tabindex")).toBe("0");
    (first.element as HTMLElement).focus();
    await first.trigger("keydown", { key: "ArrowRight" });
    await flushPromises();
    const name = wrapper.get("tr[data-index='0'] td[data-column='name']");
    expect(name.attributes("tabindex")).toBe("0");
    expect(document.activeElement).toBe(name.element);
    await name.trigger("keydown", { key: "Enter" });
    await flushPromises();
    const input = wrapper.get(".data-table-editor input");
    await input.setValue("");
    await input.trigger("keydown", { key: "Enter" });
    expect(wrapper.get(".data-table-error").text()).toContain("Required");
    await input.setValue("Renamed");
    await input.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("cell-edit")?.[0]?.[0]).toMatchObject({
      column: "name",
      value: "Renamed",
    });
    expect(wrapper.find(".data-table-editor").exists()).toBe(false);
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("locks rows: read-only with the reason, not editable", async () => {
    const wrapper = render(PartTable, {
      props: {
        ...base,
        rows: parts.slice(0, 3),
        editMode: "row",
        locked: (part: Part) => (part.key === 1 ? "Released" : undefined),
        columns: columns.map((column) =>
          column.key === "name" ? { ...column, editable: true } : column,
        ),
      },
    });
    const locked = wrapper.get("tr[data-key='1']");
    expect(locked.attributes("data-locked")).toBe("true");
    expect(locked.get(".data-table-lock-icon").attributes("aria-label")).toContain("Released");
    await locked.get("td[data-column='name']").trigger("dblclick");
    expect(wrapper.find(".data-table-editor").exists()).toBe(false);
    await wrapper.get("tr[data-key='2'] td[data-column='name']").trigger("dblclick");
    expect(wrapper.find(".data-table-editor").exists()).toBe(true);
  });

  it("expands rows into a detail controlled by the chevron", async () => {
    const wrapper = render(PartTable, {
      props: { ...base, rows: parts.slice(0, 2), expandable: true },
      slots: { detail: `<template #detail="{ row }">Detail of {{ row.name }}</template>` },
    });
    const toggle = wrapper.get("tr[data-key='1'] .data-table-toggle button");
    expect(toggle.attributes("aria-expanded")).toBe("false");
    await toggle.trigger("click");
    expect(toggle.attributes("aria-expanded")).toBe("true");
    const detail = wrapper.get(`#${toggle.attributes("aria-controls")}`);
    expect(detail.text()).toBe("Detail of Part 1");
  });

  it("groups rows with a toggle per group", async () => {
    const wrapper = render(PartTable, {
      props: { ...base, rows: parts.slice(0, 6), groupBy: "status", paging: "none" },
    });
    const groups = wrapper.findAll(".data-table-group-toggle");
    expect(groups).toHaveLength(3);
    expect(codes(wrapper)).toHaveLength(6);
    await groups[0]?.trigger("click");
    expect(groups[0]?.attributes("aria-expanded")).toBe("false");
    expect(codes(wrapper)).toHaveLength(4);
  });

  it("shows skeleton rows while loading, and an empty state with Clear filters", async () => {
    const loading = render(PartTable, { props: { ...base, rows: [], loading: true } });
    expect(loading.findAll(".data-table-skeleton").length).toBeGreaterThanOrEqual(3);
    expect(loading.get("section").attributes("aria-busy")).toBe("true");

    const empty = render(PartTable, {
      props: {
        ...base,
        filters: { name: { conditions: [{ operator: "contains", value: "zzz" }] } },
      },
    });
    expect(empty.get(".data-table-empty-title").text()).toBe(tk("common.dataTable.emptyFiltered"));
    await empty.get(".data-table-empty button").trigger("click");
    expect(codes(empty)).toHaveLength(20);
  });

  it("lazy: emits the query on mount and on sort, and shows the rows it gets", async () => {
    const wrapper = render(PartTable, {
      props: { ...base, rows: parts.slice(0, 20), total: 30, lazy: true },
    });
    const query = () => wrapper.emitted("query")?.at(-1)?.[0] as DataTableQuery;
    expect(query()).toMatchObject({ page: 1, rows: 20, first: 0, append: false });
    await wrapper.get("th[data-column='name'] button.data-table-sort").trigger("click");
    expect(query().sort).toEqual([{ field: "name", order: "asc" }]);
    // The owner's order is kept.
    expect(codes(wrapper)[0]).toBe("INL-001");
  });

  it("cards: a list with one link per card", async () => {
    const wrapper = render(PartTable, {
      props: {
        ...base,
        cards: "always",
        rowLink: () => "#",
        columns: columns.map((column) =>
          column.key === "name" ? { ...column, card: "title" as const } : column,
        ),
      },
      attachTo: document.body,
    });
    expect(wrapper.find("table").exists()).toBe(false);
    const cards = wrapper.findAll(".data-table-card");
    expect(cards.length).toBeGreaterThan(0);
    expect(cards[0]?.findAll("a")).toHaveLength(1);
    expect(cards[0]?.get("a").text()).toBe("Part 1");
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("refreshes from the toolbar button, spinning until the owner calls done", async () => {
    const wrapper = render(PartTable, { props: { ...base, refreshable: true } });
    const button = wrapper.get(`button[aria-label='${tk("common.dataTable.refresh")}']`);
    await button.trigger("click");
    const done = wrapper.emitted("refresh")?.[0]?.[0] as () => void;
    expect(typeof done).toBe("function");
    expect(wrapper.find(".data-table-toolbar [aria-busy='true']").exists()).toBe(true);
    done();
    await flushPromises();
    expect(wrapper.find(".data-table-toolbar [aria-busy='true']").exists()).toBe(false);
  });

  it("takes its texts as overrides, down to its parts and the paginator (FE-I18N-005)", () => {
    const wrapper = render(PartTable, {
      props: {
        ...base,
        refreshable: true,
        texts: { "dataTable.refresh": "Reload", "paginator.label": "Part pages" },
      },
    });
    expect(wrapper.find("button[aria-label='Reload']").exists()).toBe(true);
    expect(wrapper.get("nav.paginator").attributes("aria-label")).toBe("Part pages");
  });

  it("cards: a pull from the top refreshes on touch", async () => {
    const wrapper = render(PartTable, {
      props: { ...base, cards: "always", refreshable: true },
    });
    const cards = wrapper.get(".data-table-cards");
    const touch = (type: string, y: number) =>
      cards.element.dispatchEvent(
        Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
          touches: [{ clientY: y }],
        }),
      );
    touch("touchstart", 0);
    touch("touchmove", 200);
    await flushPromises();
    expect(wrapper.find(".data-table-pull").exists()).toBe(true);
    touch("touchend", 200);
    await flushPromises();
    expect(wrapper.emitted("refresh")).toHaveLength(1);
  });

  it("filter row: values columns take several values", async () => {
    const wrapper = render(PartTable, {
      props: { ...base, filterRow: true, filters: { status: { values: ["released", "draft"] } } },
    });
    expect(codes(wrapper)).toHaveLength(20);
    expect(wrapper.get(".data-table-chips").text()).toContain(
      tk("common.dataTable.chip", { column: "Status", value: "released, draft" }),
    );
  });
});
