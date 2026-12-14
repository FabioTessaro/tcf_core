import { describe, expect, it } from "vitest";
import { defineComponent, h, ref } from "vue";

import { render } from "@tests/utils/render";

import { useOverflow } from "./useOverflow";

function sized(element: HTMLElement, width: number): void {
  Object.defineProperty(element, "offsetWidth", { configurable: true, value: width });
  Object.defineProperty(element, "clientWidth", { configurable: true, value: width });
  element.getBoundingClientRect = () => new DOMRect(0, 0, width, 0);
}

describe("useOverflow (06.10)", () => {
  it("keeps what fits and leaves room for More", () => {
    let api: ReturnType<typeof useOverflow> | undefined;
    const Bar = defineComponent({
      setup() {
        const root = ref<HTMLElement>();
        api = useOverflow(root, {
          items: () => [...(root.value?.querySelectorAll<HTMLElement>("span") ?? [])],
          reserve: () => 40,
          gap: () => 0,
        });
        return () => h("div", { ref: root }, [h("span"), h("span"), h("span"), h("span")]);
      },
    });
    const wrapper = render(Bar);
    expect(api?.visible.value).toBe(4);
    sized(wrapper.element as HTMLElement, 250);
    for (const span of wrapper.findAll("span")) sized(span.element as HTMLElement, 100);
    api?.update();
    // 4 × 100 > 250: More (40) + two items (200) fit.
    expect(api?.visible.value).toBe(2);
    sized(wrapper.element as HTMLElement, 400);
    api?.update();
    expect(api?.visible.value).toBe(4);
    wrapper.unmount();
  });
});
