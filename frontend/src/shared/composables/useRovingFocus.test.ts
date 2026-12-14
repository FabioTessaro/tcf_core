import { describe, expect, it, vi } from "vitest";
import { defineComponent, h, ref } from "vue";

import { render } from "@tests/utils/render";

import { useRovingFocus } from "./useRovingFocus";

const Bar = defineComponent({
  props: { onMove: { type: Function, default: undefined } },
  setup(props) {
    const root = ref<HTMLElement>();
    const roving = useRovingFocus(root, {
      onMove: (item, index) => (props.onMove as ((i: number) => void) | undefined)?.(index),
    });
    return () =>
      h(
        "div",
        { ref: root, role: "toolbar", onKeydown: roving.onKeydown, onFocusin: roving.onFocusin },
        [
          h("button", { "data-roving": "" }, "A"),
          h("button", { "data-roving": "", disabled: true }, "B"),
          h("button", { "data-roving": "", "aria-disabled": "true" }, "C"),
          h("button", { "data-roving": "" }, "D"),
        ],
      );
  },
});

const key = (target: Element, name: string) =>
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }),
  );

describe("useRovingFocus (06.10)", () => {
  it("gives one tab stop and moves with the arrows, skipping disabled items", async () => {
    const onMove = vi.fn();
    const wrapper = render(Bar, { props: { onMove } });
    const [a, b, c, d] = wrapper.findAll("button").map((item) => item.element as HTMLElement);
    expect(a?.tabIndex).toBe(0);
    expect(d?.tabIndex).toBe(-1);
    a?.focus();
    key(a as HTMLElement, "ArrowRight");
    expect(document.activeElement).toBe(c);
    expect(c?.tabIndex).toBe(0);
    expect(a?.tabIndex).toBe(-1);
    expect(b?.getAttribute("tabindex")).toBeNull();
    key(c as HTMLElement, "End");
    expect(document.activeElement).toBe(d);
    key(d as HTMLElement, "ArrowRight");
    expect(document.activeElement).toBe(a);
    key(a as HTMLElement, "ArrowLeft");
    expect(document.activeElement).toBe(d);
    expect(onMove).toHaveBeenLastCalledWith(2);
    wrapper.unmount();
  });
});
