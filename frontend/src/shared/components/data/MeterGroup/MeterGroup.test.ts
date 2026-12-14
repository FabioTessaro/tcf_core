import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import MeterGroup from "./MeterGroup.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const mass = [
  { label: "Housing", value: 1.24 },
  { label: "Runners", value: 0.84 },
  { label: "Flanges", value: 0.36 },
  { label: "Fasteners", value: 0.12 },
];

describe("MeterGroup (03.11)", () => {
  it("draws the parts and the rest; the legend lists the same numbers", async () => {
    const wrapper = render(MeterGroup, {
      props: { label: "Intake system · mass", parts: mass, max: 3, unit: "kg", decimals: 2 },
    });
    expect(wrapper.get(".meter-group-total").text()).toBe(
      tk("common.meter.ofMax", { value: "2.56", max: "3.00 kg" }),
    );
    expect(wrapper.findAll(".meter-group-segment")).toHaveLength(4);
    expect(wrapper.find(".meter-group-rest").exists()).toBe(true);
    expect(wrapper.get(".meter-group-bar").attributes("aria-hidden")).toBe("true");
    const entries = wrapper.findAll(".meter-group-entry");
    expect(entries.at(0)?.text()).toContain("Housing");
    expect(entries.at(0)?.text()).toContain("1.24 kg");
    expect(entries.at(0)?.text()).toContain("41%");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("past six parts the smaller ones join Other", () => {
    const parts = Array.from({ length: 8 }, (_, index) => ({
      label: `P${index}`,
      value: 8 - index,
    }));
    const wrapper = render(MeterGroup, { props: { parts } });
    const labels = wrapper.findAll(".meter-group-entry-label").map((entry) => entry.text());
    expect(labels).toEqual(["P0", "P1", "P2", "P3", "P4", tk("common.meter.other")]);
    expect(wrapper.findAll(".meter-group-value").at(-1)?.text()).toBe("6");
  });

  it("hovering a segment highlights its legend entry", async () => {
    const wrapper = render(MeterGroup, { props: { parts: mass } });
    await wrapper.findAll(".meter-group-segment").at(1)?.trigger("pointerenter");
    expect(wrapper.findAll(".meter-group-entry").at(1)?.attributes("data-active")).toBeDefined();
  });

  it("vertical: one column per item", async () => {
    const wrapper = render(MeterGroup, {
      props: {
        parts: [
          { label: "Passed", value: 0 },
          { label: "Running", value: 0 },
          { label: "Failed", value: 0 },
        ],
        columns: [
          { label: "Mon", values: [12, 4, 2] },
          { label: "Tue", values: [8, 3, 1] },
        ],
      },
    });
    expect(wrapper.findAll(".meter-group-column")).toHaveLength(2);
    expect(
      wrapper.findAll(".meter-group-column").at(0)?.findAll(".meter-group-segment"),
    ).toHaveLength(3);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });
});
