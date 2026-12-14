import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { render } from "@tests/utils/render";

import VirtualScroller from "./VirtualScroller.vue";

enableAutoUnmount(afterEach);
// jsdom lays nothing out: the viewport is 320 px tall.
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.classList.contains("virtual-scroller-viewport") ? 320 : 0;
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

const slots = { default: `<template #default="{ item }">{{ item }}</template>` };
const names = (count: number) => Array.from({ length: count }, (_, index) => `Part ${index + 1}`);

describe("VirtualScroller (10.10)", () => {
  it("under the threshold draws every item, each with its set position", async () => {
    const wrapper = render(VirtualScroller, {
      props: { items: names(5), itemSize: 32, ariaLabel: "Parts" },
      slots,
    });
    const items = wrapper.findAll("[role=listitem]");
    expect(items).toHaveLength(5);
    expect(items.at(2)?.attributes("aria-setsize")).toBe("5");
    expect(items.at(2)?.attributes("aria-posinset")).toBe("3");
    expect(items.at(2)?.text()).toBe("Part 3");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("from the threshold draws only a window, in a body as tall as every item", async () => {
    const wrapper = render(VirtualScroller, {
      props: { items: names(10_000), itemSize: 32, ariaLabel: "Parts" },
      slots,
    });
    await nextTick();
    const body = wrapper.get(".virtual-scroller-body");
    expect(body.attributes("style")).toContain("height: 320000px");
    const drawn = wrapper.findAll("[role=listitem]").length;
    expect(drawn).toBeGreaterThan(0);
    expect(drawn).toBeLessThan(100);
    expect(wrapper.findAll("[role=listitem]").at(0)?.attributes("aria-setsize")).toBe("10000");
  });

  it("lazy: placeholders for missing items and one load per chunk", async () => {
    const wrapper = render(VirtualScroller, {
      props: { items: [], total: 5000, itemSize: 32, chunk: 200 },
      slots,
    });
    await nextTick();
    expect(wrapper.emitted("load")).toEqual([[{ start: 0, end: 200 }]]);
    expect(wrapper.find(".virtual-scroller-placeholder").exists()).toBe(true);
    expect(wrapper.find("[aria-busy=true]").exists()).toBe(true);
  });

  it("a grid draws rows of cells", () => {
    const wrapper = render(VirtualScroller, {
      props: { items: names(7), itemSize: 120, columns: 3 },
      slots,
    });
    const rows = wrapper.findAll(".virtual-scroller-row");
    expect(rows).toHaveLength(3);
    expect(rows.at(2)?.findAll("[role=listitem]")).toHaveLength(1);
  });

  it("itemRole none leaves the roles to the slot", () => {
    const wrapper = render(VirtualScroller, {
      props: { items: names(2), itemSize: 32, role: "tree", itemRole: "none" },
      slots: {
        default: `<template #default="{ item, setsize, posinset }"><div role="treeitem" :aria-setsize="setsize" :aria-posinset="posinset">{{ item }}</div></template>`,
      },
    });
    expect(wrapper.find("[role=listitem]").exists()).toBe(false);
    expect(wrapper.findAll("[role=treeitem]").at(1)?.attributes("aria-posinset")).toBe("2");
  });
});
