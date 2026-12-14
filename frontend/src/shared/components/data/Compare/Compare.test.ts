import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Compare from "./Compare.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const before = {
  src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=#b",
  alt: "Plenum, Rev B",
  label: "Rev B",
};
const after = {
  src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=#c",
  alt: "Plenum, Rev C",
  label: "Rev C",
};

describe("Compare (11.02)", () => {
  it("the handle is a slider named after both images, starting at 50 %", async () => {
    const wrapper = render(Compare, { props: { before, after } });
    const handle = wrapper.get("[role='slider']");
    expect(handle.attributes("aria-label")).toBe(
      tk("common.compare.name", { before: "Rev B", after: "Rev C" }),
    );
    expect(handle.attributes("aria-valuenow")).toBe("50");
    expect(handle.attributes("aria-valuetext")).toBe(tk("common.compare.value", { value: 50 }));
    expect(wrapper.get(".compare-frame").attributes("style")).toContain("--compare-value: 50%");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("← → step 1 %, Shift 10 %, Home End to either side", async () => {
    const wrapper = render(Compare, { props: { before, after } });
    const handle = wrapper.get("[role='slider']");
    await handle.trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([51]);
    await handle.trigger("keydown", { key: "ArrowLeft", shiftKey: true });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([41]);
    await handle.trigger("keydown", { key: "End" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([100]);
    await handle.trigger("keydown", { key: "Home" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([0]);
  });

  it("a label shows its side in full, gliding there", async () => {
    const wrapper = render(Compare, { props: { before, after } });
    const [first, second] = wrapper.findAll(".compare-label");
    expect(first?.attributes("aria-label")).toBe(tk("common.compare.showFull", { label: "Rev B" }));
    await first?.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([100]);
    expect(wrapper.get("figure").attributes("data-animating")).toBeDefined();
    await second?.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([0]);
  });

  it("dragging the handle follows the pointer; the image elsewhere does not drag on desktop", async () => {
    const wrapper = render(Compare, { props: { before, after } });
    const frame = wrapper.get(".compare-frame").element as HTMLElement;
    frame.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 400, height: 200, right: 400, bottom: 200 }) as DOMRect;
    const pointer = (type: string, x: number) =>
      new PointerEvent(type, { clientX: x, clientY: 100, pointerId: 1, button: 0, bubbles: true });
    wrapper.get("img").element.dispatchEvent(pointer("pointerdown", 100));
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    wrapper.get(".compare-handle").element.dispatchEvent(pointer("pointerdown", 200));
    window.dispatchEvent(pointer("pointermove", 300));
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([75]);
    expect(wrapper.get("figure").attributes("data-dragging")).toBeDefined();
    window.dispatchEvent(pointer("pointerup", 300));
    await wrapper.vm.$nextTick();
    expect(wrapper.get("figure").attributes("data-dragging")).toBeUndefined();
  });

  it("vertical: ↓ moves the split down", async () => {
    const wrapper = render(Compare, { props: { before, after, orientation: "vertical" } });
    const handle = wrapper.get("[role='slider']");
    expect(handle.attributes("aria-orientation")).toBe("vertical");
    await handle.trigger("keydown", { key: "ArrowDown" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([51]);
  });

  it("side by side: one zoom for both panes", async () => {
    const wrapper = render(Compare, { props: { before, after, mode: "side" } });
    const zoomIn = wrapper.findAll(".compare-zoom .button")[1];
    await zoomIn?.trigger("click");
    const transforms = wrapper
      .findAll(".compare-pane-image")
      .map((image) => image.attributes("style"));
    expect(transforms).toHaveLength(2);
    expect(transforms.every((style) => style?.includes("scale(1.5)"))).toBe(true);
    expect(wrapper.get(".compare-zoom-value").text()).toBe(
      tk("common.compare.zoom", { value: 150 }),
    );
    expect(wrapper.findAll(".compare-tag").map((tag) => tag.text())).toEqual(["Rev B", "Rev C"]);
  });

  it("fade: a slider blends the after image over the before", async () => {
    const wrapper = render(Compare, { props: { before, after, mode: "fade", modelValue: 30 } });
    expect(wrapper.get(".compare-blend").attributes("style")).toContain("opacity: 0.3");
    expect(wrapper.get("[role='slider']").attributes("aria-label")).toBe(
      tk("common.compare.blend", { before: "Rev B", after: "Rev C" }),
    );
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });
});
