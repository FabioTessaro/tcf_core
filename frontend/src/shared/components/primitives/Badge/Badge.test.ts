import { afterEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";
import { axe } from "vitest-axe";

import { resetAnnouncer } from "@shared/composables";
import { render } from "@tests/utils/render";

import Badge from "./Badge.vue";

const polite = () => document.querySelector('[data-announcer="polite"]')?.textContent;

afterEach(() => {
  resetAnnouncer();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Badge (03.03)", () => {
  it("shows a neutral count inline", async () => {
    const wrapper = render(Badge, { props: { count: 4 } });
    const mark = wrapper.get(".badge-mark");
    expect(mark.text()).toBe("4");
    expect(mark.attributes("data-tone")).toBe("neutral");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("caps at 99+", () => {
    expect(
      render(Badge, { props: { count: 120 } })
        .get(".badge-mark")
        .text(),
    ).toBe("99+");
    expect(
      render(Badge, { props: { count: 12, max: 9 } })
        .get(".badge-mark")
        .text(),
    ).toBe("9+");
  });

  it("is a danger mark on the corner of its slot", () => {
    const wrapper = render(Badge, {
      props: { count: 3 },
      slots: { default: () => h("span", { class: "anchor" }, "Bell") },
    });
    expect(wrapper.get(".badge").attributes("data-overlay")).toBe("true");
    expect(wrapper.get(".badge-mark").attributes("data-tone")).toBe("danger");
    expect(wrapper.find(".anchor").exists()).toBe(true);
  });

  it("draws a silent slanted dot", () => {
    const mark = render(Badge, { props: { kind: "dot", tone: "accent" } }).get(".badge-mark");
    expect(mark.attributes("data-kind")).toBe("dot");
    expect(mark.attributes("aria-hidden")).toBe("true");
    expect(mark.find(".badge-dot").exists()).toBe(true);
  });

  it("reads its label instead of the mark", () => {
    const wrapper = render(Badge, { props: { count: 4, label: "4 new" } });
    expect(wrapper.get(".badge-mark").attributes("aria-hidden")).toBe("true");
    expect(wrapper.get(".badge-label").text()).toBe("4 new");
  });

  it("announces label changes politely, at most once a minute", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => setTimeout(fn, 0));
    const wrapper = render(Badge, { props: { count: 1, label: "1 new", announce: true } });
    await wrapper.setProps({ count: 2, label: "2 new" });
    vi.advanceTimersByTime(1);
    expect(polite()).toBe("2 new");
    await wrapper.setProps({ count: 3, label: "3 new" });
    await nextTick();
    vi.advanceTimersByTime(30_000);
    expect(polite()).toBe("2 new");
    vi.advanceTimersByTime(30_001);
    expect(polite()).toBe("3 new");
  });
});
