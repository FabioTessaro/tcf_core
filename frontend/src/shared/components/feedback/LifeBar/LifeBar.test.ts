import { describe, expect, it } from "vitest";

import { render } from "@tests/utils/render";

import LifeBar from "./LifeBar.vue";

describe("LifeBar (03.12)", () => {
  it("runs for its duration in the severity colour, hidden from screen readers", () => {
    const bar = render(LifeBar, { props: { duration: 5000, tone: "warning" } }).get(".life-bar");
    expect(bar.attributes("style")).toContain("--life: 5000ms");
    expect(bar.attributes("data-tone")).toBe("warning");
    expect(bar.attributes("aria-hidden")).toBe("true");
  });

  it("pauses, and reports the end of its life", async () => {
    const wrapper = render(LifeBar, { props: { duration: 5000, paused: true } });
    expect(wrapper.get(".life-bar").attributes("data-paused")).toBe("true");
    await wrapper.get(".life-bar").trigger("animationend");
    expect(wrapper.emitted("end")).toHaveLength(1);
  });
});
