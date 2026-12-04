import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";

import Split from "./Split.vue";

const slots = { start: "<p>List</p>", end: "<p>Record</p>" };

describe("Split (02.10)", () => {
  it("puts the start pane first, fixed at 320 with a line, by default", () => {
    const wrapper = render(Split, { slots });
    const body = wrapper.get(".split-body");
    expect(body.attributes("data-fixed")).toBe("start");
    expect(body.attributes("data-pane")).toBe("m");
    expect(body.attributes("data-divider")).toBe("true");
    expect(wrapper.findAll(".split-pane").map((p) => p.text())).toEqual(["List", "Record"]);
  });

  it("names the panes as regions when they hold their own controls", async () => {
    const wrapper = render(Split, {
      props: { fixed: "end", paneSize: "l", divider: false, startLabel: "Parts", endLabel: "Part" },
      slots,
    });
    const panes = wrapper.findAll(".split-pane");
    expect(panes.map((p) => p.attributes("role"))).toEqual(["region", "region"]);
    expect(panes.map((p) => p.attributes("aria-label"))).toEqual(["Parts", "Part"]);
    expect(wrapper.get(".split-body").attributes("data-divider")).toBeUndefined();
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("has no region role without labels", () => {
    expect(render(Split, { slots }).find("[role='region']").exists()).toBe(false);
  });
});
