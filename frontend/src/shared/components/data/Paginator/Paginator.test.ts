import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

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
    expect(wrapper.get("nav").attributes("aria-label")).toBe(tk("common.paginator.label"));
    expect(wrapper.text()).toContain(
      tk("common.paginator.range", { from: 51, to: 60, total: 240 }),
    );
    const current = wrapper.get("[aria-current=page]");
    expect(current.text()).toBe("6");
    expect(current.attributes("aria-label")).toBe(tk("common.paginator.page", { page: 6 }));
    await wrapper.get(`[aria-label='${tk("common.paginator.next")}']`).trigger("click");
    expect(wrapper.emitted("update:page")?.at(-1)).toEqual([7]);
    await wrapper.get(`[aria-label='${tk("common.paginator.last")}']`).trigger("click");
    expect(wrapper.emitted("change")?.at(-1)).toEqual([{ page: 24, rows: 10 }]);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("disables first and previous on the first page", () => {
    const wrapper = render(Paginator, { props: { page: 1, rows: 10, total: 30 } });
    expect(
      wrapper.get(`[aria-label='${tk("common.paginator.first")}']`).attributes("disabled"),
    ).toBeDefined();
    expect(
      wrapper.get(`[aria-label='${tk("common.paginator.previous")}']`).attributes("disabled"),
    ).toBeDefined();
    expect(
      wrapper.get(`[aria-label='${tk("common.paginator.next")}']`).attributes("disabled"),
    ).toBeUndefined();
  });

  it("filtering: matches of total and Clear", async () => {
    const wrapper = render(Paginator, {
      props: { page: 1, rows: 20, total: 36, totalAll: 240 },
    });
    expect(wrapper.text()).toContain(tk("common.paginator.matches", { count: 36, total: 240 }));
    await wrapper.get(".paginator-link").trigger("click");
    expect(wrapper.emitted("clear-filters")).toHaveLength(1);
  });

  it("selection: the count, Select all and clearing", async () => {
    const wrapper = render(Paginator, {
      props: { page: 1, rows: 20, total: 240, selected: 20 },
    });
    expect(wrapper.text()).toContain(tk("common.selection.count", { count: 20 }, 20));
    await wrapper.get(".paginator-link").trigger("click");
    expect(wrapper.emitted("select-all")).toHaveLength(1);
    await wrapper.get(`[aria-label='${tk("common.selection.clear")}']`).trigger("click");
    expect(wrapper.emitted("clear-selection")).toHaveLength(1);
  });

  it("simple and compact variants", async () => {
    const simple = render(Paginator, {
      props: { page: 3, rows: 20, total: 240, variant: "simple" },
    });
    expect(simple.text()).toContain(tk("common.paginator.range", { from: 41, to: 60, total: 240 }));
    expect(simple.text()).toContain(tk("common.paginator.previousText"));
    const compact = render(Paginator, {
      props: { page: 3, rows: 20, total: 240, variant: "compact" },
    });
    expect(compact.get(".paginator-compact").text()).toBe(
      tk("common.paginator.pageOf", { page: 3, count: 12 }),
    );
    expect(compact.find(".paginator-pages").exists()).toBe(false);
    expect(await axe(compact.element)).toHaveNoViolations();
  });

  it("takes its texts as overrides, placeholders and slots kept (FE-I18N-005)", () => {
    const compact = render(Paginator, {
      props: {
        page: 3,
        rows: 20,
        total: 240,
        variant: "compact",
        texts: { "paginator.pageOf": "{page} / {count}", "paginator.label": "Pages" },
      },
    });
    expect(compact.get(".paginator-compact").text()).toBe("3 / 12");
    expect(compact.get("nav").attributes("aria-label")).toBe("Pages");
    expect(compact.findAll(".paginator-compact .paginator-number").map((n) => n.text())).toEqual([
      "3",
      "12",
    ]);
  });

  it("jump to page replaces the page list", () => {
    const wrapper = render(Paginator, {
      props: { page: 1, rows: 20, total: 2400, jump: true },
    });
    expect(wrapper.find(".paginator-pages").exists()).toBe(false);
    expect(
      wrapper
        .find(`input[aria-label='${tk("common.paginator.goToLabel", { count: 120 })}']`)
        .exists(),
    ).toBe(true);
  });
});
