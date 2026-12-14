import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { render } from "@tests/utils/render";

import BottomSheet from "./BottomSheet.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const pointer = (type: string, clientY: number) => {
  const event = new Event(type, { bubbles: true }) as PointerEvent;
  Object.defineProperties(event, {
    clientY: { value: clientY },
    pointerId: { value: 1 },
    button: { value: 0 },
  });
  return event;
};

describe("BottomSheet (08.01)", () => {
  it("a modal dialog named by its title; focus inside; the page inert and still", async () => {
    const page = document.createElement("button");
    page.textContent = "Trigger";
    document.body.append(page);
    page.focus();
    const wrapper = render(BottomSheet, {
      props: { open: true, title: "INL-0420", subtitle: "Plenum, upper" },
      slots: { default: "<button>Duplicate</button><button>Delete</button>" },
    });
    await nextTick();
    await nextTick();
    const sheet = document.querySelector<HTMLElement>(".sheet");
    expect(sheet?.getAttribute("role")).toBe("dialog");
    expect(sheet?.getAttribute("aria-modal")).toBe("true");
    const title = document.getElementById(sheet?.getAttribute("aria-labelledby") ?? "");
    expect(title?.textContent).toBe("INL-0420");
    expect(document.activeElement?.textContent).toBe("Duplicate");
    expect(document.documentElement.hasAttribute("data-scroll-locked")).toBe(true);
    expect(await axe(document.body)).toHaveNoViolations();
    await wrapper.setProps({ open: false });
    expect(document.documentElement.hasAttribute("data-scroll-locked")).toBe(false);
  });

  it("the scrim, Escape and the close button close it", async () => {
    const wrapper = render(BottomSheet, {
      props: { open: true, title: "Edit part", closable: true },
      slots: { default: "<input aria-label='Mass' />" },
    });
    await nextTick();
    document.querySelector<HTMLElement>(".sheet-scrim")?.click();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
    document.querySelector<HTMLElement>(".sheet-close")?.click();
    expect(wrapper.emitted("update:open")).toHaveLength(3);
    expect(document.querySelector(".sheet-close")?.hasAttribute("data-visible")).toBe(true);
  });

  it("drag: down past a third closes, up snaps to 90 %, a small move settles back", async () => {
    const wrapper = render(BottomSheet, {
      props: { open: true, title: "Status" },
      slots: { default: "<p>Options</p>" },
    });
    await nextTick();
    const sheet = document.querySelector<HTMLElement>(".sheet");
    const grip = document.querySelector<HTMLElement>(".sheet-grip");
    if (!sheet || !grip) throw new Error("no sheet");
    sheet.getBoundingClientRect = () => ({ height: 300 }) as DOMRect;
    grip.dispatchEvent(pointer("pointerdown", 500));
    grip.dispatchEvent(pointer("pointermove", 380));
    grip.dispatchEvent(pointer("pointerup", 380));
    await nextTick();
    expect(sheet.dataset.snap).toBe("full");
    grip.dispatchEvent(pointer("pointerdown", 500));
    grip.dispatchEvent(pointer("pointermove", 540));
    await nextTick();
    expect(sheet.style.transform).toBe("translateY(40px)");
    grip.dispatchEvent(pointer("pointerup", 540));
    await nextTick();
    expect(sheet.style.transform).toBe("");
    grip.dispatchEvent(pointer("pointerdown", 100));
    grip.dispatchEvent(pointer("pointermove", 250));
    grip.dispatchEvent(pointer("pointerup", 250));
    await nextTick();
    // From 90 % down past a third: back to the content height.
    expect(sheet.dataset.snap).toBe("content");
    grip.dispatchEvent(pointer("pointerdown", 100));
    grip.dispatchEvent(pointer("pointermove", 250));
    grip.dispatchEvent(pointer("pointerup", 250));
    expect(wrapper.emitted("update:open")).toEqual([[false]]);
  });

  it("persistent: a region resting as a peek, no scrim, the page usable; a tap opens it", async () => {
    render(BottomSheet, {
      props: { open: true, title: "Viewer", persistent: true },
      slots: { default: "<p>Details</p>" },
    });
    await nextTick();
    const sheet = document.querySelector<HTMLElement>(".sheet");
    expect(sheet?.getAttribute("role")).toBe("region");
    expect(sheet?.dataset.snap).toBe("peek");
    expect(document.querySelector(".sheet-scrim")).toBeNull();
    expect(document.documentElement.hasAttribute("data-scroll-locked")).toBe(false);
    const grip = document.querySelector<HTMLElement>(".sheet-grip");
    grip?.dispatchEvent(pointer("pointerdown", 700));
    grip?.dispatchEvent(pointer("pointerup", 700));
    await nextTick();
    expect(sheet?.dataset.snap).toBe("content");
  });

  it("rises with the on-screen keyboard", async () => {
    const listeners: Array<() => void> = [];
    const viewport = {
      height: 800,
      offsetTop: 0,
      addEventListener: (_: string, fn: () => void) => listeners.push(fn),
      removeEventListener: () => {},
    };
    Object.defineProperty(window, "visualViewport", { value: viewport, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
    render(BottomSheet, { props: { open: true, title: "Edit" }, slots: { default: "<p>x</p>" } });
    await nextTick();
    viewport.height = 500;
    for (const fn of listeners) fn();
    await nextTick();
    expect(document.querySelector<HTMLElement>(".sheet")?.style.bottom).toBe("300px");
    Object.defineProperty(window, "visualViewport", { value: undefined, configurable: true });
  });
});
