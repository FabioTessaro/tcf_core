import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { renderTemplate } from "@tests/utils/render";

import ScrollArea from "./ScrollArea.vue";

function size(element: HTMLElement, values: Record<string, number>): void {
  for (const [name, value] of Object.entries(values))
    Object.defineProperty(element, name, { configurable: true, value, writable: true });
}

describe("ScrollArea (06.06)", () => {
  it("is a focusable, labelled region when nothing inside is focusable", async () => {
    const wrapper = renderTemplate(
      `<ScrollArea label="Revisions" max-height="10rem"><p v-for="n in 20" :key="n">Rev {{ n }}</p></ScrollArea>`,
      { ScrollArea },
    );
    const viewport = wrapper.get(".scroll-area-viewport").element as HTMLElement;
    size(viewport, { scrollHeight: 800, clientHeight: 160, scrollTop: 0 });
    viewport.dispatchEvent(new Event("scroll"));
    await nextTick();
    expect(viewport.getAttribute("tabindex")).toBe("0");
    expect(viewport.getAttribute("role")).toBe("region");
    expect(wrapper.get(".scroll-area").attributes("data-more")).toBeDefined();
    expect(wrapper.get(".scroll-area").attributes("data-scrolled")).toBeUndefined();
    size(viewport, { scrollTop: 640 });
    viewport.dispatchEvent(new Event("scroll"));
    await nextTick();
    expect(wrapper.get(".scroll-area").attributes("data-scrolled")).toBeDefined();
    expect(wrapper.get(".scroll-area").attributes("data-more")).toBeUndefined();
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("is not a tab stop when its content has controls", async () => {
    const wrapper = renderTemplate(`<ScrollArea><button>Open</button></ScrollArea>`, {
      ScrollArea,
    });
    await nextTick();
    expect(wrapper.get(".scroll-area-viewport").attributes("tabindex")).toBeUndefined();
  });

  it("horizontal rows get arrows out of the tab order", async () => {
    const wrapper = renderTemplate(
      `<ScrollArea orientation="horizontal" arrows><button>Inlet</button></ScrollArea>`,
      { ScrollArea },
    );
    const viewport = wrapper.get(".scroll-area-viewport").element as HTMLElement;
    let scrolled = 0;
    size(viewport, { scrollWidth: 900, clientWidth: 300, scrollLeft: 0 });
    viewport.scrollBy = ((options: ScrollToOptions) =>
      (scrolled = options.left ?? 0)) as typeof viewport.scrollBy;
    viewport.dispatchEvent(new Event("scroll"));
    await nextTick();
    const arrows = wrapper.findAll(".scroll-area-arrow");
    expect(arrows).toHaveLength(1);
    expect(arrows[0]?.attributes("tabindex")).toBe("-1");
    await arrows[0]?.trigger("click");
    expect(scrolled).toBe(270);
  });
});
