import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import TitleBar from "./TitleBar.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const tick = async () => {
  for (let i = 0; i < 4; i += 1) await nextTick();
};

describe("TitleBar (07.09)", () => {
  it("section: a header with the page's h1; past two actions the rest fold into More", async () => {
    const run = vi.fn();
    const wrapper = render(TitleBar, {
      props: {
        title: "Parts",
        actions: [
          { label: "Search", icon: "search", run },
          { label: "Filter", icon: "filter_list" },
          { label: "Settings", icon: "settings" },
        ],
      },
    });
    expect(wrapper.get("header h1").text()).toBe("Parts");
    const buttons = wrapper.findAll("button").map((button) => button.attributes("aria-label"));
    expect(buttons).toEqual(["Search", tk("common.menu.more")]);
    await wrapper.get('[aria-label="Search"]').trigger("click");
    expect(run).toHaveBeenCalledOnce();
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("section: an optional menu button opens the drawer", async () => {
    const wrapper = render(TitleBar, { props: { title: "Parts", leading: "menu" } });
    const menu = wrapper.get("button");
    expect(menu.attributes("aria-label")).toBe(tk("common.menuBar.open"));
    expect(menu.attributes("aria-haspopup")).toBe("dialog");
    await menu.trigger("click");
    expect(wrapper.emitted("menu")).toHaveLength(1);
  });

  it("detail: back names its target; the subtitle shares the title's line", async () => {
    const wrapper = render(TitleBar, {
      props: { variant: "detail", title: "INL-0420", subtitle: "Plenum", backLabel: "Parts" },
    });
    const back = wrapper.get("button");
    expect(back.attributes("aria-label")).toBe(tk("common.menu.back", { label: "Parts" }));
    await back.trigger("click");
    expect(wrapper.emitted("back")).toHaveLength(1);
    expect(wrapper.get("h1").text()).toBe("INL-0420 · Plenum");
  });

  it("task: close discards, the primary is a text button", async () => {
    const wrapper = render(TitleBar, {
      props: { variant: "task", title: "New part", doneLabel: "Save", doneDisabled: true },
    });
    const [close, done] = wrapper.findAll("button");
    expect(close?.attributes("aria-label")).toBe(tk("common.close"));
    expect(done?.text()).toBe("Save");
    expect(done?.attributes("disabled")).toBeDefined();
    await close?.trigger("click");
    expect(wrapper.emitted("close")).toHaveLength(1);
  });

  it("selection: the count is the title and Clear emits", async () => {
    const wrapper = render(TitleBar, { props: { variant: "selection", count: 3 } });
    expect(wrapper.get("h1").text()).toBe(tk("common.selection.count", { count: 3 }, 3));
    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("close")).toHaveLength(1);
  });

  it("search: the field takes focus and submits", async () => {
    const wrapper = render(TitleBar, {
      props: { variant: "search", searchLabel: "Search parts", query: "inl" },
      attachTo: document.body,
    });
    await tick();
    const field = wrapper.get("input");
    expect(document.activeElement).toBe(field.element);
    expect(wrapper.find('[role="search"]').exists()).toBe(true);
    await wrapper.get("form").trigger("submit");
    expect(wrapper.emitted("submit")?.[0]).toEqual(["inl"]);
  });
});
