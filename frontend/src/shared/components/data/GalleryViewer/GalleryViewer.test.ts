import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { phoneQuery } from "@shared/constants";
import { fakeMatchMedia, render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import GalleryViewer from "./GalleryViewer.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

const photos = Array.from({ length: 12 }, (_, index) => ({
  key: index,
  src: `data:image/gif;base64,R0lGODlhAQABAAAAACw=#${index}`,
  alt: `Manifold photo ${index + 1}`,
  title: `Manifold 4-1 · ${index + 1}`,
  caption: "Rev B",
  width: 800,
  height: 600,
}));

const dialog = () => document.querySelector<HTMLElement>("[role='dialog']");
const key = (name: string) =>
  dialog()?.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true }));

function mount(index = 2) {
  return render(GalleryViewer, { props: { items: photos, open: true, index } });
}

describe("GalleryViewer (11.03.2)", () => {
  it("a modal dialog named by the image's title, with its position and tools", async () => {
    const wrapper = mount();
    await wrapper.vm.$nextTick();
    expect(dialog()?.getAttribute("aria-modal")).toBe("true");
    expect(dialog()?.getAttribute("aria-label")).toBe("Manifold 4-1 · 3");
    expect(dialog()?.querySelector(".gallery-viewer-count")?.textContent?.trim()).toBe(
      tk("common.viewer.count", { index: 3, count: 12 }),
    );
    const tools = [...(dialog()?.querySelectorAll(".gallery-viewer-tools .button") ?? [])];
    expect(tools.map((tool) => tool.getAttribute("aria-label"))).toEqual([
      tk("common.viewer.zoomOut"),
      tk("common.viewer.zoomIn"),
      tk("common.viewer.download"),
      tk("common.viewer.close"),
    ]);
    expect(tools[2]?.getAttribute("download")).not.toBeNull();
    expect(
      dialog()
        ?.querySelector(".gallery-viewer-thumb[aria-current='true']")
        ?.getAttribute("aria-label"),
    ).toBe(tk("common.viewer.show", { index: 3 }));
    expect(await axe(dialog() as HTMLElement)).toHaveNoViolations();
  });

  it("a skeleton in the image's ratio until it loads", async () => {
    mount();
    await new Promise((resolve) => setTimeout(resolve));
    const skeleton = dialog()?.querySelector<HTMLElement>(".gallery-viewer-skeleton");
    expect(skeleton?.style.aspectRatio).toMatch(/^1\.333/);
    dialog()?.querySelector("img.gallery-viewer-image")?.dispatchEvent(new Event("load"));
    await new Promise((resolve) => setTimeout(resolve));
    expect(dialog()?.querySelector(".gallery-viewer-skeleton")).toBeNull();
  });

  it("← → change image, + − zoom, Escape closes", async () => {
    const wrapper = mount();
    await wrapper.vm.$nextTick();
    key("ArrowRight");
    expect(wrapper.emitted("update:index")?.at(-1)).toEqual([3]);
    key("ArrowLeft");
    expect(wrapper.emitted("update:index")?.at(-1)).toEqual([1]);
    key("+");
    await wrapper.vm.$nextTick();
    expect(dialog()?.querySelector(".gallery-viewer-zoom")?.textContent?.trim()).toBe(
      tk("common.viewer.zoom", { value: 150 }),
    );
    key("-");
    await wrapper.vm.$nextTick();
    expect(dialog()?.querySelector(".gallery-viewer-zoom")).toBeNull();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
  });

  it("the arrows stop at the ends", async () => {
    const wrapper = mount(0);
    await wrapper.vm.$nextTick();
    const [previous, next] = [...(dialog()?.querySelectorAll(".gallery-viewer-arrow") ?? [])];
    expect(previous?.hasAttribute("disabled")).toBe(true);
    (next as HTMLElement).click();
    expect(wrapper.emitted("update:index")?.at(-1)).toEqual([1]);
  });

  it("phones: the count and × only, the title under the image, no strip", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia([phoneQuery]).matchMedia);
    const wrapper = mount();
    await wrapper.vm.$nextTick();
    const tools = [...(dialog()?.querySelectorAll(".gallery-viewer-tools .button") ?? [])];
    expect(tools.map((tool) => tool.getAttribute("aria-label"))).toEqual([
      tk("common.viewer.close"),
    ]);
    expect(dialog()?.querySelector(".gallery-viewer-strip")).toBeNull();
    expect(dialog()?.querySelector(".gallery-viewer-info")?.textContent).toContain(
      "Rev B · Swipe for the next",
    );
  });
});
