import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { h } from "vue";

import { resetAnnouncer } from "@shared/composables";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Skeleton from "./Skeleton.vue";

const slots = {
  placeholder: () => h("span", { class: "shape" }),
  default: () => h("p", { class: "content" }, "Results"),
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => setTimeout(fn, 0));
});
afterEach(() => {
  resetAnnouncer();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Skeleton (03.14)", () => {
  it("is aria-busy with the placeholder while loading, then shows the content", async () => {
    const wrapper = render(Skeleton, { props: { loading: true }, slots });
    expect(wrapper.get(".skeleton").attributes("aria-busy")).toBe("true");
    expect(wrapper.find(".shape").exists()).toBe(true);
    expect(wrapper.find(".content").exists()).toBe(false);
    await wrapper.setProps({ loading: false });
    expect(wrapper.get(".skeleton").attributes("aria-busy")).toBeUndefined();
    expect(wrapper.find(".content").exists()).toBe(true);
  });

  it("replaces the placeholder with a message after 10 s, and announces a slow load's end", async () => {
    const wrapper = render(Skeleton, {
      props: { loading: true, doneMessage: "Results loaded" },
      slots,
    });
    vi.advanceTimersByTime(10_000);
    await wrapper.vm.$nextTick();
    expect(wrapper.find(".shape").exists()).toBe(false);
    expect(wrapper.get("[role='status']").text()).toBe(tk("common.skeleton.slow"));
    await wrapper.setProps({ loading: false });
    vi.runAllTimers();
    expect(document.querySelector('[data-announcer="polite"]')?.textContent).toBe("Results loaded");
  });

  it("stays silent at the end of a fast load", async () => {
    const wrapper = render(Skeleton, {
      props: { loading: true, doneMessage: "Results loaded" },
      slots,
    });
    vi.advanceTimersByTime(500);
    await wrapper.setProps({ loading: false });
    vi.runAllTimers();
    expect(document.querySelector('[data-announcer="polite"]')).toBeNull();
  });
});
