import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h } from "vue";
import { axe } from "vitest-axe";

import { resetAnnouncer } from "@shared/composables";
import { render } from "@tests/utils/render";

import BlockUI from "./BlockUI.vue";

const slots = { default: () => h("button", { class: "edit" }, "Edit") };
const polite = () => document.querySelector('[data-announcer="polite"]')?.textContent;

// Unmounting clears the 200 ms card timer: left running, it fired after the test
// environment was torn down and failed the run (document is not defined).
enableAutoUnmount(afterEach);

afterEach(() => {
  resetAnnouncer();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("BlockUI (03.04)", () => {
  it("leaves the content usable while not blocked", async () => {
    const wrapper = render(BlockUI, { props: { blocked: false, message: "Saving…" }, slots });
    expect(wrapper.get(".block-ui-content").attributes("inert")).toBeUndefined();
    expect(wrapper.find(".block-ui-card").exists()).toBe(false);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("makes the content inert and the region busy, with a card saying what happens", async () => {
    const wrapper = render(BlockUI, {
      props: { blocked: true, message: "Saving test results…" },
      slots,
    });
    expect(wrapper.get(".block-ui").attributes("aria-busy")).toBe("true");
    expect(wrapper.get(".block-ui-content").attributes("inert")).toBeDefined();
    expect(wrapper.get(".block-ui-message").text()).toBe("Saving test results…");
    expect(wrapper.find(".spinner").exists()).toBe(true);
    expect(wrapper.find("[aria-modal]").exists()).toBe(false);
  });

  it("shows no spinner when it waits on a person", () => {
    const wrapper = render(BlockUI, {
      props: { blocked: true, locked: true, message: "Anna Weber is editing", scope: "page" },
      slots,
    });
    expect(wrapper.find(".spinner").exists()).toBe(false);
    expect(wrapper.get(".block-ui").attributes("data-scope")).toBe("page");
  });

  it("reads the card once after 200 ms and announces the end", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => setTimeout(fn, 0));
    const wrapper = render(BlockUI, {
      props: { blocked: false, message: "Saving…", doneMessage: "Saved" },
      slots,
    });
    await wrapper.setProps({ blocked: true });
    vi.advanceTimersByTime(199);
    expect(polite()).toBeUndefined();
    vi.advanceTimersByTime(2);
    expect(polite()).toBe("Saving…");
    await wrapper.setProps({ blocked: false });
    vi.runAllTimers();
    expect(polite()).toBe("Saved");
  });
});
