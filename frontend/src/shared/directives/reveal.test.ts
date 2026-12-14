import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, withDirectives } from "vue";

import { fakeMatchMedia, render } from "@tests/utils/render";

import { resetReveal, vReveal } from "./reveal";

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;
let callback: Callback;
const observed = new Set<Element>();

class FakeObserver {
  constructor(fn: Callback) {
    callback = fn;
  }
  observe(element: Element) {
    observed.add(element);
  }
  unobserve(element: Element) {
    observed.delete(element);
  }
  disconnect() {
    observed.clear();
  }
}

const Blocks = defineComponent({
  props: { count: { type: Number, default: 1 }, rise: Boolean },
  setup(props) {
    return () =>
      h(
        "div",
        Array.from({ length: props.count }, (_, i) =>
          withDirectives(h("section", { tabindex: 0, "data-i": i }, `Block ${i}`), [
            [vReveal, { rise: props.rise }],
          ]),
        ),
      );
  },
});

const blocks = (wrapper: ReturnType<typeof render>) =>
  wrapper.findAll("section").map((w) => w.element as HTMLElement);
const enter = (elements: HTMLElement[], visible: boolean) =>
  callback(
    elements.map((target) => ({
      target,
      isIntersecting: visible,
      intersectionRatio: visible ? 0.5 : 0,
    })),
  );

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", FakeObserver);
  vi.stubGlobal("matchMedia", fakeMatchMedia().matchMedia);
});
afterEach(() => {
  resetReveal();
  vi.unstubAllGlobals();
});

describe("v-reveal (03.01)", () => {
  it("shows blocks already in view at once", () => {
    const wrapper = render(Blocks);
    const [block] = blocks(wrapper);
    if (!block) throw new Error("no block");
    enter([block], true);
    expect(block.dataset.reveal).toBe("shown");
    expect(block.style.transition).toBe("none");
    expect(observed.has(block)).toBe(false);
  });

  it("hides blocks below the fold, then fades them in once, staggered", () => {
    const wrapper = render(Blocks, { props: { count: 8, rise: true } });
    const all = blocks(wrapper);
    enter(all, false);
    expect(all.every((b) => b.style.opacity === "0")).toBe(true);
    expect(all[0]?.style.translate).toBe("0 var(--distance-m)");
    enter(all, true);
    expect(all.every((b) => b.dataset.reveal === "shown" && b.style.opacity === "")).toBe(true);
    expect(all[1]?.style.transition).toContain("calc(var(--delay-stagger) * 1 + 0ms)");
    // Six at most: the seventh and eighth start with the sixth.
    expect(all[7]?.style.transition).toContain("calc(var(--delay-stagger) * 5 + 0ms)");
    expect(observed.size).toBe(0);
  });

  it("shows a block that receives focus at once", async () => {
    const wrapper = render(Blocks);
    const [block] = blocks(wrapper);
    if (!block) throw new Error("no block");
    enter([block], false);
    block.focus();
    expect(block.dataset.reveal).toBe("shown");
    expect(block.style.transition).toBe("none");
  });

  it("does nothing with reduced motion", () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia(["(prefers-reduced-motion: reduce)"]).matchMedia);
    const wrapper = render(Blocks);
    expect(observed.size).toBe(0);
    expect(blocks(wrapper)[0]?.dataset.reveal).toBeUndefined();
  });

  it("stops observing on unmount", () => {
    const wrapper = render(Blocks);
    expect(observed.size).toBe(1);
    wrapper.unmount();
    expect(observed.size).toBe(0);
  });
});
