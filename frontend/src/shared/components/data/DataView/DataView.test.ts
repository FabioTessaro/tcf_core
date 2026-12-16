import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { resetAnnouncer } from "@shared/composables";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import { compareValues, sortItems, visibleSlice } from "./data-view-model";
import type { DataViewQuery } from "./DataView.types";
import DataView from "./DataView.vue";
import DataViewItem from "./DataViewItem.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  resetAnnouncer();
  localStorage.clear();
  document.body.innerHTML = "";
});

const parts = Array.from({ length: 30 }, (_, index) => ({
  key: index + 1,
  name: `Part ${index + 1}`,
  mass: (index * 7) % 30,
}));
const sortFields = [
  { value: "name", label: "Name" },
  { value: "mass", label: "Mass", desc: "Heaviest first", asc: "Lightest first" },
];
const slots = {
  item: `<template #item="{ item }"><DataViewItem :title="item.name" /></template>`,
};
const global = { components: { DataViewItem } };
const titles = (wrapper: ReturnType<typeof render>) =>
  wrapper.findAll(".data-view-item-link").map((link) => link.text());
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

describe("data view model", () => {
  it("compares numbers, text with numbers, and puts empty values last", () => {
    expect(compareValues(2, 10)).toBeLessThan(0);
    expect(compareValues("Part 2", "Part 10")).toBeLessThan(0);
    expect(compareValues(undefined, "a")).toBeGreaterThan(0);
  });

  it("sorts stably in either direction and slices pages", () => {
    const items = [
      { key: 1, v: 2 },
      { key: 2, v: 1 },
      { key: 3, v: 2 },
    ];
    expect(sortItems(items, { field: "v", order: "desc" }).map((item) => item.key)).toEqual([
      1, 3, 2,
    ]);
    expect(visibleSlice([1, 2, 3, 4, 5], "paginator", 2, 2)).toEqual([3, 4]);
    expect(visibleSlice([1, 2, 3, 4, 5], "load-more", 2, 2)).toEqual([1, 2, 3, 4]);
    expect(visibleSlice([1, 2, 3], "none", 9, 1)).toEqual([1, 2, 3]);
  });
});

describe("DataView (10.02)", () => {
  it("a named list of listitems, sorted and paged, with a layout radio group", async () => {
    const wrapper = render(DataView, {
      props: { items: parts, title: "Parts", sortFields, rows: 5 },
      slots,
      global,
      attachTo: document.body,
    });
    expect(wrapper.get("section").attributes("aria-labelledby")).toBe(
      wrapper.get("h2").attributes("id"),
    );
    expect(wrapper.get(".data-view-count").text()).toBe("30");
    expect(wrapper.findAll(".data-view-entry")).toHaveLength(5);
    expect(titles(wrapper)).toEqual(["Part 1", "Part 2", "Part 3", "Part 4", "Part 5"]);
    expect(wrapper.find(`[aria-label='${tk("common.dataView.layout")}']`).exists()).toBe(true);
    expect(await axe(wrapper.element)).toHaveNoViolations();

    await wrapper
      .get(`[aria-label='${tk("common.paginator.page", { page: 2 })}']`)
      .trigger("click");
    expect(titles(wrapper)[0]).toBe("Part 6");
  });

  it("the sort control picks a field and a direction, and announces it", async () => {
    const wrapper = render(DataView, {
      props: { items: parts, title: "Parts", sortFields, rows: 3 },
      slots,
      global,
      attachTo: document.body,
    });
    const trigger = wrapper.get(".data-view-sort-trigger");
    expect(trigger.attributes("aria-label")).toBe(
      tk("common.dataView.sortLabel", { field: "Name", order: tk("common.dataView.ascending") }),
    );
    await trigger.trigger("click");
    const option = (label: string) =>
      [...document.querySelectorAll<HTMLElement>("[role=radio]")].find(
        (item) => item.textContent?.trim() === label,
      );
    option("Mass")?.click();
    await wrapper.vm.$nextTick();
    option("Heaviest first")?.click();
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted("update:sort")?.at(-1)?.[0]).toEqual({ field: "mass", order: "desc" });
    expect(titles(wrapper)[0]).toBe("Part 18"); // mass 29
    await frame();
    expect(document.body.textContent).toContain(
      tk("common.dataView.sorted", { field: "Mass", order: "Heaviest first" }),
    );
  });

  it("switches and remembers the layout", async () => {
    const first = render(DataView, {
      props: { items: parts, title: "Parts", persistKey: "tcf_core.tests.parts" },
      slots,
      global,
    });
    await first
      .findAll(`[aria-label='${tk("common.dataView.layout")}'] [role=radio]`)
      .at(1)
      ?.trigger("click");
    expect(first.emitted("update:layout")?.[0]).toEqual(["grid"]);
    first.unmount();
    const second = render(DataView, {
      props: { items: parts, title: "Parts", persistKey: "tcf_core.tests.parts" },
      slots,
      global,
    });
    expect(second.get("section").attributes("data-layout")).toBe("grid");
  });

  it("Load more shows the next rows and focuses the first new one", async () => {
    const wrapper = render(DataView, {
      props: { items: parts, title: "Parts", paging: "load-more", rows: 10 },
      slots,
      global,
      attachTo: document.body,
    });
    expect(wrapper.text()).toContain(
      tk("common.paginator.loadMoreCount", { shown: 10, total: 30 }),
    );
    await wrapper.get(".load-more button").trigger("click");
    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();
    expect(wrapper.findAll(".data-view-entry")).toHaveLength(20);
    await frame();
    expect(document.activeElement?.textContent?.trim()).toBe("Part 11");
  });

  it("lazy: queries on mount and on changes, skeletons first, then dims for a page", async () => {
    const wrapper = render(DataView, {
      props: { items: [], title: "Parts", lazy: true, total: 30, rows: 10, loading: true },
      slots,
      global,
      attachTo: document.body,
    });
    expect(wrapper.emitted("query")?.[0]?.[0]).toEqual({
      page: 1,
      rows: 10,
      first: 0,
      sort: undefined,
      append: false,
    });
    expect(wrapper.get("section").attributes("aria-busy")).toBe("true");
    expect(wrapper.findAll(".data-view-skeleton").length).toBeGreaterThan(0);

    await wrapper.setProps({ items: parts.slice(0, 10), loading: false });
    expect(wrapper.find(".data-view-skeleton").exists()).toBe(false);
    await wrapper
      .get(`[aria-label='${tk("common.paginator.page", { page: 2 })}']`)
      .trigger("click");
    const query = wrapper.emitted("query")?.at(-1)?.[0] as DataViewQuery;
    expect(query).toMatchObject({ page: 2, first: 10, append: false });
    await wrapper.setProps({ loading: true });
    expect(wrapper.find(".data-view-body[data-dimmed]").exists()).toBe(true);
    expect(wrapper.get(".data-view-spinner").text()).toBe(
      tk("common.dataView.loadingPage", { page: 2 }),
    );
    await frame();
    expect(document.body.textContent).toContain(tk("common.dataView.loadingPage", { page: 2 }));
  });

  it("shows the empty state", () => {
    const wrapper = render(DataView, { props: { items: [], title: "Parts" }, slots, global });
    expect(wrapper.get(".data-view-empty").text()).toBe(tk("common.dataView.empty"));
  });
});
