import { describe, expect, it } from "vitest";
import { h } from "vue";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";

import Inline from "./Inline.vue";

describe("Inline (02.05)", () => {
  it("is a wrapping row, start-aligned, centred across, 8 apart", () => {
    const row = render(Inline, { slots: { default: "<span>A</span>" } }).get(".inline");
    expect(row.attributes("data-gap")).toBe("2");
    expect(row.attributes("data-align")).toBe("start");
    expect(row.attributes("data-cross")).toBe("center");
    expect(row.attributes("data-nowrap")).toBeUndefined();
  });

  it("aligns dialog actions to the end, stacks them on phones, keeps DOM order", () => {
    const wrapper = render(Inline, {
      props: { align: "end", stackOnPhone: true, wrap: false, gap: "3" },
      slots: { default: () => [h("button", "Cancel"), h("button", "Save")] },
    });
    const row = wrapper.get(".inline");
    expect(row.attributes("data-align")).toBe("end");
    expect(row.attributes("data-stack-on-phone")).toBe("true");
    expect(row.attributes("data-nowrap")).toBe("");
    expect(wrapper.findAll("button").map((b) => b.text())).toEqual(["Cancel", "Save"]);
  });

  it("is a list for a row of tags", async () => {
    const wrapper = render(Inline, {
      props: { as: "ul" },
      slots: { default: () => [h("li", "AlSi10Mg"), h("li", "Ti6Al4V")] },
    });
    expect(wrapper.get("ul").findAll("li")).toHaveLength(2);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });
});
