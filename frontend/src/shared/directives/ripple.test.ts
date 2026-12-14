/* eslint-disable vue/one-component-per-file -- the harness: a button host and a table row host */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, withDirectives } from "vue";

import { fakeMatchMedia, render } from "@tests/utils/render";

import { vRipple } from "./ripple";

const Row = defineComponent({
  setup: () => () =>
    h("table", [h("tbody", [withDirectives(h("tr", [h("td", "A"), h("td", "B")]), [[vRipple]])])]),
});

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

  it("ripples on a left mouse click too, with :active as its pressed state", () => {
    const button = render(Host).get("button").element;
    button.dispatchEvent(pointer("pointerdown", { pointerType: "mouse", button: 0 }));
    expect(button.querySelector("[data-ripple]")).not.toBeNull();
    expect(button.dataset.pressed).toBeUndefined();
    button.dispatchEvent(pointer("pointerup", { pointerType: "mouse" }));
    vi.runAllTimers();
    expect(button.querySelector("[data-ripple]")).toBeNull();
  });

  it("ignores other mouse buttons, pen and disabled controls", () => {
    const button = render(Host).get("button").element;
    button.dispatchEvent(pointer("pointerdown", { pointerType: "mouse", button: 2 }));
    button.dispatchEvent(pointer("pointerdown", { pointerType: "pen" }));
    expect(button.querySelector("[data-ripple]")).toBeNull();
    const disabled = render(Host, { props: { disabled: true } }).get("button").element;
    disabled.dispatchEvent(pointer("pointerdown"));
    expect(disabled.dataset.pressed).toBeUndefined();
    expect(disabled.querySelector("[data-ripple]")).toBeNull();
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

  it("on a table row, draws the band in each cell: the row gains no cell", () => {
    const row = render(Row).get("tr").element as HTMLTableRowElement;
    row.dispatchEvent(pointer("pointerdown", { clientX: 10 }));
    expect([...row.children].every((child) => child.tagName === "TD")).toBe(true);
    expect(row.querySelectorAll("td > [data-ripple]")).toHaveLength(2);
    row.dispatchEvent(pointer("pointerup"));
    vi.runAllTimers();
    expect(row.querySelector("[data-ripple]")).toBeNull();
    expect(row.cells[0]?.style.position).toBe("");
  });

  it("keeps a cell positioned while a second press's band is still there", () => {
    const row = render(Row).get("tr").element as HTMLTableRowElement;
    row.dispatchEvent(pointer("pointerdown", { clientX: 10 }));
    row.dispatchEvent(pointer("pointerup"));
    vi.advanceTimersByTime(20);
    row.dispatchEvent(pointer("pointerdown", { clientX: 10 }));
    row.dispatchEvent(pointer("pointerup"));
    // The first band is gone, the second not yet: its cell stays its box.
    vi.advanceTimersByTime(40);
    expect(row.querySelectorAll("td > [data-ripple]")).toHaveLength(2);
    expect(row.cells[0]?.style.position).toBe("relative");
    vi.runAllTimers();
    expect(row.cells[0]?.style.position).toBe("");
  });
});
