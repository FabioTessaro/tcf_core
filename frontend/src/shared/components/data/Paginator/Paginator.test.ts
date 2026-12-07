import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";

import { pageKeepingRow, pageWindow } from "./page-window";
import Paginator from "./Paginator.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

describe("pageWindow (10.05.1)", () => {
  it("keeps first and last, folds gaps of two or more into …", () => {
    expect(pageWindow(6, 24)).toEqual([1, "gap-start", 4, 5, 6, 7, 8, "gap-end", 24]);
    expect(pageWindow(1, 24)).toEqual([1, 2, 3, 4, 5, "gap-end", 24]);
    expect(pageWindow(24, 24)).toEqual([1, "gap-start", 20, 21, 22, 23, 24]);
    // A gap of one page shows the page.
    expect(pageWindow(4, 9)).toEqual([1, 2, 3, 4, 5, 6, "gap-end", 9]);
    expect(pageWindow(2, 3)).toEqual([1, 2, 3]);
    expect(pageWindow(1, 0)).toEqual([]);
  });

  it("changing rows per page keeps the first visible row", () => {
    // Page 6 of 10 shows row 51; with 20 per page row 51 is on page 3.
    expect(pageKeepingRow(6, 10, 20)).toBe(3);
    expect(pageKeepingRow(3, 20, 10)).toBe(5);
  });
});

describe("Paginator (10.05)", () => {
  it("full: range, window, current page and the step buttons", async () => {
    const wrapper = render(Paginator, { props: { page: 6, rows: 10, total: 240 } });
    expect(wrapper.get("nav").attributes("aria-label")).toBe("Pagination");
    expect(wrapper.text()).toContain("51–60 of 240");
    const current = wrapper.get("[aria-current=page]");
    expect(current.text()).toBe("6");
    expect(current.attributes("aria-label")).toBe("Page 6");
    await wrapper.get("[aria-label='Next page']").trigger("click");
    expect(wrapper.emitted("update:page")?.at(-1)).toEqual([7]);
    await wrapper.get("[aria-label='Last page']").trigger("click");
    expect(wrapper.emitted("change")?.at(-1)).toEqual([{ page: 24, rows: 10 }]);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("disables first and previous on the first page", () => {
    const wrapper = render(Paginator, { props: { page: 1, rows: 10, total: 30 } });
    expect(wrapper.get("[aria-label='First page']").attributes("disabled")).toBeDefined();
    expect(wrapper.get("[aria-label='Previous page']").attributes("disabled")).toBeDefined();
    expect(wrapper.get("[aria-label='Next page']").attributes("disabled")).toBeUndefined();
  });

  it("filtering: matches of total and Clear", async () => {
    const wrapper = render(Paginator, {
      props: { page: 1, rows: 20, total: 36, totalAll: 240 },
    });
    expect(wrapper.text()).toContain("36 of 240 match");
    await wrapper.get(".paginator-link").trigger("click");
    expect(wrapper.emitted("clear-filters")).toHaveLength(1);
  });

  it("selection: the count, Select all and clearing", async () => {
    const wrapper = render(Paginator, {
      props: { page: 1, rows: 20, total: 240, selected: 20 },
    });
    expect(wrapper.text()).toContain("20 selected");
    await wrapper.get(".paginator-link").trigger("click");
    expect(wrapper.emitted("select-all")).toHaveLength(1);
    await wrapper.get("[aria-label='Clear selection']").trigger("click");
    expect(wrapper.emitted("clear-selection")).toHaveLength(1);
  });

  it("simple and compact variants", async () => {
    const simple = render(Paginator, {
      props: { page: 3, rows: 20, total: 240, variant: "simple" },
    });
    expect(simple.text()).toContain("41–60 of 240");
    expect(simple.text()).toContain("Previous");
    const compact = render(Paginator, {
      props: { page: 3, rows: 20, total: 240, variant: "compact" },
    });
    expect(compact.get(".paginator-compact").text()).toBe("Page 3 of 12");
    expect(compact.find(".paginator-pages").exists()).toBe(false);
    expect(await axe(compact.element)).toHaveNoViolations();
  });

  it("jump to page replaces the page list", () => {
    const wrapper = render(Paginator, {
      props: { page: 1, rows: 20, total: 2400, jump: true },
    });
    expect(wrapper.find(".paginator-pages").exists()).toBe(false);
    expect(wrapper.find("input[aria-label='Go to page, 1 to 120']").exists()).toBe(true);
  });
});
