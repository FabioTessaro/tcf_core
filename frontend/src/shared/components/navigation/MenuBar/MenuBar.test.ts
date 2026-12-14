import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { phoneQuery } from "@shared/constants";
import { fakeMatchMedia, renderTemplate } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import MenuBar from "./MenuBar.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const menus = [
  { label: "File", items: [{ label: "Open" }, { label: "Save" }] },
  { label: "View", items: [{ label: "Wireframe" }, { label: "Shaded" }] },
  { label: "Tools", items: [{ label: "Measure" }] },
];

const tick = async () => {
  for (let i = 0; i < 4; i += 1) await nextTick();
};

const key = (name: string, target: Element | null = document.activeElement) =>
  target?.dispatchEvent(
    new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }),
  );

function mount() {
  return renderTemplate(
    `<MenuBar :menus="menus" label="Viewer">
      <template #brand><strong>TCF</strong></template>
      <template #end><button>Share</button></template>
    </MenuBar>`,
    { MenuBar },
    () => ({ menus }),
  );
}

describe("MenuBar (07.06)", () => {
  it("a menubar of menuitem triggers, one tab stop; the right zone is outside", async () => {
    const wrapper = mount();
    await nextTick();
    const bar = wrapper.get('[role="menubar"]');
    expect(bar.attributes("aria-label")).toBe("Viewer");
    const triggers = bar.findAll('[role="menuitem"]');
    expect(triggers).toHaveLength(3);
    expect(triggers.filter((t) => t.attributes("tabindex") === "0")).toHaveLength(1);
    expect(bar.text()).not.toContain("Share");
    (triggers[0]?.element as HTMLElement).focus();
    key("ArrowRight");
    expect(document.activeElement).toBe(triggers[1]?.element);
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("↓ opens a menu; → inside it switches to the next menu", async () => {
    const wrapper = mount();
    await nextTick();
    const triggers = wrapper.findAll('[role="menuitem"]');
    (triggers[0]?.element as HTMLElement).focus();
    key("ArrowDown");
    await tick();
    expect(document.activeElement?.textContent?.trim()).toBe("Open");
    key("ArrowRight");
    await tick();
    expect(triggers[1]?.attributes("aria-expanded")).toBe("true");
    expect(triggers[0]?.attributes("aria-expanded")).toBe("false");
    expect(document.activeElement?.textContent?.trim()).toBe("Wireframe");
    // Pointing at another trigger while open opens it.
    triggers[2]?.element.dispatchEvent(new Event("pointerenter"));
    await tick();
    expect(triggers[2]?.attributes("aria-expanded")).toBe("true");
  });

  it("phones: a menu button opens a drawer with a section per menu", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia([phoneQuery]).matchMedia);
    const wrapper = mount();
    await wrapper.get(`[aria-label="${tk("common.menuBar.open")}"]`).trigger("click");
    await tick();
    const drawer = document.querySelector('[role="dialog"]');
    expect(drawer?.getAttribute("aria-label")).toBe(tk("common.menuBar.drawer"));
    expect(document.activeElement?.getAttribute("aria-label")).toBe(tk("common.close"));
    expect(
      [...(drawer?.querySelectorAll(".accordion-title") ?? [])].map((n) => n.textContent),
    ).toEqual(["File", "View", "Tools"]);
  });
});
