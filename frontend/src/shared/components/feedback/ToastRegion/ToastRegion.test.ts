import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { clearToasts, resetAnnouncer, showToast } from "@shared/composables";
import { fakeMatchMedia, render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import ToastRegionComponent from "./ToastRegion.vue";

// The real list transitions: the stub would drop the <ol>.
const ToastRegion = ToastRegionComponent;
const real = { global: { stubs: { TransitionGroup: false } } };

enableAutoUnmount(afterEach);
afterEach(() => {
  clearToasts();
  resetAnnouncer();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const region = () => document.querySelector<HTMLElement>(".toast-region");

describe("ToastRegion (09.02.2)", () => {
  it("a labelled region, newest first, at most 3 then '+n more'", async () => {
    render(ToastRegion, real);
    for (const summary of ["One", "Two", "Three", "Four", "Five"]) showToast({ summary });
    await nextTick();
    expect(region()?.getAttribute("aria-label")).toBe(tk("common.toast.region"));
    expect(region()?.dataset.position).toBe("top-left");
    const summaries = () =>
      [...document.querySelectorAll(".toast-summary")].map((node) => node.textContent);
    expect(summaries()).toEqual(["Five", "Four", "Three"]);
    expect(document.querySelector(".toast-more")?.textContent).toContain(
      tk("common.toast.more", { count: 2 }),
    );
    document.querySelector<HTMLElement>(".toast-more button")?.click();
    await nextTick();
    expect(summaries()).toHaveLength(5);
    expect(await axe(region() as HTMLElement)).toHaveNoViolations();
    document.querySelector<HTMLElement>(".toast-close")?.click();
    // After its leave transition.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(summaries()).toHaveLength(4);
  });

  it("announces each toast once: politely, errors assertively", async () => {
    render(ToastRegion, real);
    showToast({ summary: "Saved", detail: "Draft 3." });
    showToast({ summary: "Upload failed", severity: "danger" });
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(document.querySelector("[data-announcer='polite']")?.textContent).toContain(
      "Saved Draft 3.",
    );
    expect(document.querySelector("[data-announcer='assertive']")?.textContent).toContain(
      "Upload failed",
    );
  });

  it("F6 moves focus into the region and back", async () => {
    render(ToastRegion, real);
    const page = document.createElement("button");
    document.body.append(page);
    page.focus();
    showToast({ summary: "Moved", actions: [{ label: "Undo", run: () => {} }] });
    await nextTick();
    const f6 = () =>
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "F6", cancelable: true }));
    f6();
    expect(region()?.contains(document.activeElement)).toBe(true);
    f6();
    expect(document.activeElement).toBe(page);
  });

  it("phones show one; the cut sits away from the edge", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia(["(width < 40.0625em)"]).matchMedia);
    render(ToastRegion, { ...real, props: { position: "top-right", cut: true } });
    showToast({ summary: "A" });
    showToast({ summary: "B" });
    await nextTick();
    expect(document.querySelectorAll(".toast")).toHaveLength(1);
    expect(document.querySelector(".toast")?.getAttribute("data-cut")).toBe("left");
  });
});
