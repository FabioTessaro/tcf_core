import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { resetAnnouncer } from "@shared/composables";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import ProgressBar from "./ProgressBar.vue";

afterEach(() => {
  resetAnnouncer();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("ProgressBar (03.12)", () => {
  it("is a progressbar named by its visible label, with value, min and max", async () => {
    const wrapper = render(ProgressBar, { props: { label: "Exporting STEP files", value: 40 } });
    const bar = wrapper.get("[role='progressbar']");
    const label = wrapper.get(`#${bar.attributes("aria-labelledby")}`);
    expect(label.text()).toBe("Exporting STEP files");
    expect(bar.attributes("aria-valuenow")).toBe("40");
    expect(bar.attributes("aria-valuemin")).toBe("0");
    expect(bar.attributes("aria-valuemax")).toBe("100");
    expect(wrapper.get(".progress-value").text()).toBe("40%");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("leaves the value out while indeterminate", () => {
    const wrapper = render(ProgressBar, { props: { label: "Preparing" } });
    const bar = wrapper.get("[role='progressbar']");
    expect(bar.attributes("aria-valuenow")).toBeUndefined();
    expect(bar.attributes("data-indeterminate")).toBe("true");
    expect(wrapper.find(".progress-value").exists()).toBe(false);
  });

  it("never moves backwards, but a new task starts from 0", async () => {
    const wrapper = render(ProgressBar, { props: { label: "Upload", value: 0 } });
    const now = () => wrapper.get("[role='progressbar']").attributes("aria-valuenow");
    await wrapper.setProps({ value: 60 });
    await wrapper.setProps({ value: 50 });
    expect(now()).toBe("60");
    await wrapper.setProps({ value: 0 });
    expect(now()).toBe("0");
  });

  it("shows the time left and announces completion", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => setTimeout(fn, 0));
    const wrapper = render(ProgressBar, {
      props: { label: "Upload", value: 90, timeLeft: "10 s left", tone: "success" },
    });
    expect(wrapper.get(".progress-time").text()).toBe("10 s left");
    expect(wrapper.get(".progress").attributes("data-tone")).toBe("success");
    await wrapper.setProps({ value: 100 });
    vi.runAllTimers();
    expect(document.querySelector('[data-announcer="polite"]')?.textContent).toBe(
      tk("common.progress.done", { label: "Upload" }),
    );
  });
});
