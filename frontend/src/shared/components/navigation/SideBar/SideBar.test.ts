import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { resetHotkeys, resetPreferences } from "@shared/composables";
import { phoneQuery } from "@shared/constants";
import { fakeMatchMedia, render, renderTemplate } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import SideBar from "./SideBar.vue";
import type { SideBarSection } from "./SideBar.types";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.unstubAllGlobals();
  resetHotkeys();
  resetPreferences();
  localStorage.clear();
  document.body.innerHTML = "";
});

const tick = async () => {
  for (let i = 0; i < 4; i += 1) await nextTick();
};

const key = (
  name: string,
  init: KeyboardEventInit = {},
  target: Element | Window | null = document.activeElement,
) =>
  target?.dispatchEvent(
    new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init }),
  );

const add = vi.fn();
const sections: SideBarSection[] = [
  {
    label: "Work",
    items: [
      { label: "Home", icon: "home", href: "/" },
      {
        label: "Parts",
        icon: "inventory_2",
        items: [
          { label: "Released", href: "/parts/released" },
          {
            label: "Drafts",
            href: "/parts/drafts",
            items: [{ label: "Mine", href: "/parts/drafts/mine" }],
          },
        ],
      },
      {
        label: "Orders",
        icon: "list_alt",
        href: "/orders",
        badge: 2,
        actions: [{ label: "Add", icon: "add", run: add }],
      },
    ],
  },
];

function mount(props: Record<string, unknown> = {}) {
  return render(SideBar, { props: { sections, label: "Parts app", ...props } });
}

describe("SideBar (07.07)", () => {
  it("is a nav; the current page's parents start open and it has aria-current", async () => {
    const wrapper = mount({ current: "Mine" });
    await tick();
    expect(wrapper.get("nav").attributes("aria-label")).toBe("Parts app");
    const parts = wrapper.get("[aria-controls][aria-expanded]");
    expect(parts.attributes("aria-expanded")).toBe("true");
    expect(wrapper.get('[aria-current="page"]').text()).toBe("Mine");
    expect(await axe(wrapper.element.parentElement as HTMLElement)).toHaveNoViolations();
  });

  it("groups are disclosures", async () => {
    const wrapper = mount();
    const parts = wrapper.get("[aria-controls][aria-expanded]");
    expect(parts.attributes("aria-expanded")).toBe("false");
    const list = document.getElementById(parts.attributes("aria-controls") ?? "");
    expect(list?.closest("[inert]")).not.toBeNull();
    await parts.trigger("click");
    expect(parts.attributes("aria-expanded")).toBe("true");
    expect(list?.closest("[inert]")).toBeNull();
  });

  it("Ctrl+B collapses it to a rail with icon links and flyouts; remembered", async () => {
    const wrapper = mount({ persist: "tcf_core.tests.parts" });
    key("b", { ctrlKey: true }, window);
    await tick();
    expect(wrapper.emitted("update:collapsed")?.[0]).toEqual([true]);
    expect(wrapper.find(".side-bar").attributes("data-rail")).toBeDefined();
    expect(wrapper.find(".side-bar-label").exists()).toBe(false);
    const home = wrapper.get('a[href="/"]');
    expect(home.attributes("aria-label")).toBe("Home");
    const parts = wrapper.get('[aria-haspopup="menu"][aria-label="Parts"]');
    parts.element.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    await tick();
    expect(document.querySelector('[role="menu"]')?.getAttribute("aria-label")).toBe("Parts");
    const stored = Object.keys(localStorage).find((name) =>
      name.endsWith("tcf_core.tests.parts.collapsed"),
    );
    expect(stored && localStorage.getItem(stored)).toBe("true");
  });

  it("the edge rail is a separator: keys resize in steps of 8, a click collapses", async () => {
    const wrapper = mount({ resizable: true });
    const handle = wrapper.get('[role="separator"]');
    expect(handle.attributes("aria-valuenow")).toBe("240");
    await handle.trigger("keydown", { key: "ArrowRight" });
    expect(handle.attributes("aria-valuenow")).toBe("248");
    await handle.trigger("keydown", { key: "End" });
    expect(handle.attributes("aria-valuenow")).toBe("400");
    await handle.trigger("dblclick");
    expect(handle.attributes("aria-valuenow")).toBe("240");
    await handle.trigger("pointerdown", { button: 0, clientX: 240 });
    await handle.trigger("pointerup", { clientX: 240 });
    expect(wrapper.find(".side-bar").attributes("data-rail")).toBeDefined();
  });

  it("the header button collapses it; hover actions are named with their item", async () => {
    const wrapper = mount();
    const toggle = wrapper.get(".side-bar-toggle");
    expect(toggle.attributes("aria-label")).toBe(tk("common.sideBar.collapse"));
    expect(toggle.attributes("aria-expanded")).toBe("true");
    await wrapper.get('[aria-label="Add: Orders"]').trigger("click");
    expect(add).toHaveBeenCalledWith(expect.objectContaining({ label: "Orders" }));
    await toggle.trigger("click");
    expect(wrapper.emitted("update:collapsed")?.[0]).toEqual([true]);
    expect(toggle.attributes("aria-label")).toBe(tk("common.sideBar.expand"));
  });

  it("overlay with a backdrop is modal: focus moves in, Escape closes and returns it", async () => {
    const opener = document.createElement("button");
    document.body.append(opener);
    opener.focus();
    const wrapper = mount({
      collapsible: "offcanvas",
      mode: "overlay",
      backdrop: true,
      collapsed: true,
    });
    await tick();
    expect(wrapper.get(".side-bar").attributes("inert")).toBeDefined();
    await wrapper.setProps({ collapsed: false });
    await tick();
    expect(wrapper.find(".side-bar-backdrop").exists()).toBe(true);
    expect(wrapper.get(".side-bar").attributes("aria-modal")).toBe("true");
    expect(wrapper.get(".side-bar").element.contains(document.activeElement)).toBe(true);
    key("Escape");
    await tick();
    expect(wrapper.emitted("update:collapsed")?.at(-1)).toEqual([true]);
    expect(document.activeElement).toBe(opener);
  });

  it("phones: a long-press on a row opens its actions in a sheet", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", fakeMatchMedia([phoneQuery]).matchMedia);
    mount({ drawer: true });
    await tick();
    const row = document.querySelector("[data-actions] a") as HTMLElement;
    row.dispatchEvent(
      Object.assign(new Event("pointerdown", { bubbles: true }), {
        pointerType: "touch",
        button: 0,
        clientX: 5,
        clientY: 5,
      }),
    );
    vi.advanceTimersByTime(500);
    await tick();
    const sheet = [...document.querySelectorAll('[role="dialog"]')].at(-1);
    expect(sheet?.textContent).toContain("Add");
    vi.useRealTimers();
  });

  it("F6 moves between regions", async () => {
    renderTemplate(
      `<div><SideBar :sections="sections" label="Nav" current="Home" /><main data-f6-region><button id="in-main">Go</button></main></div>`,
      { SideBar },
      () => ({ sections }),
    );
    await tick();
    (document.getElementById("in-main") as HTMLElement).focus();
    key("F6");
    expect(document.activeElement?.getAttribute("aria-current")).toBe("page");
    key("F6");
    expect(document.activeElement?.id).toBe("in-main");
  });

  it("on phones it is the drawer", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia([phoneQuery]).matchMedia);
    const wrapper = mount({ drawer: true });
    await tick();
    const dialog = document.querySelector('[role="dialog"]');
    expect(dialog?.getAttribute("aria-label")).toBe("Parts app");
    (dialog?.querySelector('a[href="/"]') as HTMLElement).click();
    expect(wrapper.emitted("update:drawer")?.[0]).toEqual([false]);
  });
});
