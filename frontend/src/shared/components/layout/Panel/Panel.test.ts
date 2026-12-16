import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { resetPreferences } from "@shared/composables";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Panel from "./Panel.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  resetPreferences();
  localStorage.clear();
  document.body.innerHTML = "";
});

const run = vi.fn();
const actions = [
  { label: "Filter", icon: "filter_list" as const, run },
  { label: "Add", icon: "add" as const },
  { label: "History", icon: "history" as const },
  { label: "Export", icon: "download" as const },
  { label: "Print", icon: "print" as const },
];

describe("Panel (06.05)", () => {
  it("is a section labelled by its title", async () => {
    const wrapper = render(Panel, {
      props: { title: "Revisions", icon: "history", count: 12 },
      slots: { default: "<p>Rev C</p>", footer: "<span>Updated 2 h ago</span>" },
    });
    const id = wrapper.attributes("aria-labelledby");
    expect(document.getElementById(id ?? "")?.textContent).toBe("Revisions");
    expect(wrapper.get("h2").text()).toContain("12");
    expect(wrapper.find("footer").exists()).toBe(true);
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("shows three actions and folds the rest into more", async () => {
    const wrapper = render(Panel, { props: { title: "Parts", actions } });
    const buttons = wrapper.findAll(".panel-actions button");
    expect(buttons.map((b) => b.attributes("aria-label"))).toEqual([
      "Filter",
      "Add",
      "History",
      tk("common.menu.moreLabel", { label: "Parts" }),
    ]);
    await buttons[0]?.trigger("click");
    expect(run).toHaveBeenCalled();
    expect(wrapper.emitted("action")?.[0]?.[0]).toMatchObject({ label: "Filter" });
  });

  it("the title row toggles; collapsed keeps the summary and remembers", async () => {
    const wrapper = render(Panel, {
      props: {
        title: "Attachments",
        collapsible: true,
        summary: "3 files",
        persist: "tcf_core.tests.attachments",
      },
      slots: { default: "<p>file.pdf</p>" },
    });
    const toggle = wrapper.get("button.panel-toggle");
    expect(toggle.attributes("aria-expanded")).toBe("true");
    await toggle.trigger("click");
    expect(toggle.attributes("aria-expanded")).toBe("false");
    expect(wrapper.get(".panel-collapse").attributes("inert")).toBeDefined();
    expect(toggle.text()).toContain("3 files");
    expect(wrapper.emitted("update:collapsed")?.[0]).toEqual([true]);
    await nextTick();
    expect(localStorage.getItem("portal:pref:tcf_core.tests.attachments.collapsed")).toBe("true");
  });
});
