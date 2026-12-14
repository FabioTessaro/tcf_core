import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";

import { render } from "@tests/utils/render";

import { layout, register, scrollRegion } from "./sticky-stack";
import Sticky from "./Sticky.vue";

function bar(height: number): HTMLElement {
  const element = document.createElement("div");
  Object.defineProperty(element, "offsetHeight", { value: height });
  return element;
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

describe("sticky-stack (02.12)", () => {
  it("stacks offsets in DOM order and pads the region's scrolling", () => {
    const region = document.createElement("div");
    region.style.overflowY = "auto";
    const first = bar(56);
    const second = bar(40);
    const action = bar(64);
    region.append(first, second, action);
    document.body.append(region);
    expect(scrollRegion(first)).toBe(region);
    const off = [register(second, "top"), register(first, "top"), register(action, "bottom")];
    expect(first.style.getPropertyValue("--sticky-offset")).toBe("0px");
    expect(second.style.getPropertyValue("--sticky-offset")).toBe("56px");
    expect(action.style.getPropertyValue("--sticky-offset")).toBe("0px");
    expect(region.style.scrollPaddingTop).toBe("96px");
    expect(region.style.scrollPaddingBottom).toBe("64px");
    off[1]?.();
    expect(second.style.getPropertyValue("--sticky-offset")).toBe("0px");
    expect(region.style.scrollPaddingTop).toBe("40px");
    off[0]?.();
    off[2]?.();
    expect(region.style.scrollPaddingTop).toBe("");
    layout(document.createElement("div"));
  });

  it("falls back to the document's scroller", () => {
    const element = bar(10);
    document.body.append(element);
    expect(scrollRegion(element)).toBe(document.scrollingElement ?? document.documentElement);
  });
});

describe("Sticky (02.12)", () => {
  it("renders a sticky bar with a sentinel on its scrolling side, and passes attributes on", () => {
    const Page = defineComponent({
      setup: () => () =>
        h("div", { style: "overflow-y: auto" }, [
          h(Sticky, { class: "page-header", "aria-label": "Header" }, () => "Title"),
          h(Sticky, { edge: "bottom" }, () => "Actions"),
        ]),
    });
    const wrapper = render(Page);
    const [top, bottom] = wrapper.findAll(".sticky");
    expect(top?.classes()).toContain("page-header");
    expect(top?.attributes("aria-label")).toBe("Header");
    expect(top?.attributes("data-edge")).toBe("top");
    expect(top?.element.previousElementSibling?.classList.contains("sticky-sentinel")).toBe(true);
    expect(bottom?.attributes("data-edge")).toBe("bottom");
    expect(bottom?.element.nextElementSibling?.classList.contains("sticky-sentinel")).toBe(true);
    wrapper.unmount();
  });

  it("marks itself stuck once content scrolls past it", async () => {
    vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => {
      fn(0);
      return 1;
    });
    const wrapper = render(Sticky, { slots: { default: "Title" } });
    const sticky = wrapper.get(".sticky").element as HTMLElement;
    const sentinel = sticky.previousElementSibling as HTMLElement;
    sentinel.getBoundingClientRect = () => ({ top: -20, bottom: -20 }) as DOMRect;
    sticky.getBoundingClientRect = () => ({ top: 0, bottom: 56 }) as DOMRect;
    window.dispatchEvent(new Event("scroll"));
    await wrapper.vm.$nextTick();
    expect(wrapper.get(".sticky").attributes("data-stuck")).toBe("true");
    wrapper.unmount();
  });
});
