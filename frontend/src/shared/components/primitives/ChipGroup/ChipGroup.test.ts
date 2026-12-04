import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";

import ChipGroup from "./ChipGroup.vue";

// The real TransitionGroup renders the list element.
const global = { stubs: { TransitionGroup: false } };

const chips = [
  { key: "a", label: "AlSi10Mg" },
  { key: "b", label: "Ti6Al4V" },
];

describe("ChipGroup (03.05)", () => {
  it("is a named list of chips", async () => {
    const wrapper = render(ChipGroup, { props: { chips, label: "Materials" }, global });
    const list = wrapper.get("ul");
    expect(list.attributes("aria-label")).toBe("Materials");
    expect(list.findAll("li")).toHaveLength(2);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("reports which chip to remove or switch, by key", async () => {
    const wrapper = render(ChipGroup, {
      props: { chips: [...chips, { key: "f", label: "Open", kind: "filter" as const }] },
      global,
    });
    await wrapper.findAll("button")[1]?.trigger("click");
    expect(wrapper.emitted("remove")).toEqual([["b"]]);
    await wrapper.findAll("button")[2]?.trigger("click");
    expect(wrapper.emitted("update:selected")).toEqual([["f", true]]);
  });
});
