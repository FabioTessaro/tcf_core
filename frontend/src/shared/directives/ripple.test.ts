import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, withDirectives } from "vue";

import { fakeMatchMedia, render } from "@tests/utils/render";

import { vRipple } from "./ripple";

const Host = defineComponent({
  props: { disabled: Boolean },
  setup: (props) => () =>
    withDirectives(h("button", { disabled: props.disabled }, "Release"), [[vRipple]]),
});

function pointer(type: string, init: PointerEventInit = {}): PointerEvent {
  return new PointerEvent(type, { bubbles: true, pointerType: "touch", ...init });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", fakeMatchMedia().matchMedia);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("v-ripple (01.13.3)", () => {
  it("shows the band and the pressed state on touch, and removes both after release", () => {
    const button = render(Host).get("button").element;
    button.dispatchEvent(pointer("pointerdown", { clientX: 10 }));
    expect(button.dataset.pressed).toBe("");
    expect(button.querySelector("[data-ripple]")).not.toBeNull();
    button.dispatchEvent(pointer("pointerup"));
    vi.runAllTimers();
    expect(button.dataset.pressed).toBeUndefined();
    expect(button.querySelector("[data-ripple]")).toBeNull();
  });

  it("ignores mouse and pen, and disabled controls", () => {
    const wrapper = render(Host);
    const button = wrapper.get("button").element;
    button.dispatchEvent(pointer("pointerdown", { pointerType: "mouse" }));
    expect(button.dataset.pressed).toBeUndefined();
    const disabled = render(Host, { props: { disabled: true } }).get("button").element;
    disabled.dispatchEvent(pointer("pointerdown"));
    expect(disabled.dataset.pressed).toBeUndefined();
  });

  it("fades when the finger moves away", () => {
    const button = render(Host).get("button").element;
    button.dispatchEvent(pointer("pointerdown", { clientX: 0, clientY: 0 }));
    button.dispatchEvent(pointer("pointermove", { clientX: 40, clientY: 0 }));
    vi.runAllTimers();
    expect(button.querySelector("[data-ripple]")).toBeNull();
  });

  it("restarts on a new touch: one band at a time", () => {
    const button = render(Host).get("button").element;
    button.dispatchEvent(pointer("pointerdown", { clientX: 5 }));
    button.dispatchEvent(pointer("pointerdown", { clientX: 20 }));
    expect(button.querySelectorAll("[data-ripple]")).toHaveLength(1);
  });

  it("with reduced motion shows only the pressed state", () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia(["(prefers-reduced-motion: reduce)"]).matchMedia);
    const button = render(Host).get("button").element;
    button.dispatchEvent(pointer("pointerdown"));
    expect(button.dataset.pressed).toBe("");
    expect(button.querySelector("[data-ripple]")).toBeNull();
  });

  it("cleans up on unmount", () => {
    const wrapper = render(Host);
    const button = wrapper.get("button").element;
    button.dispatchEvent(pointer("pointerdown"));
    wrapper.unmount();
    expect(button.dataset.pressed).toBeUndefined();
  });
});
