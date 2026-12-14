import { describe, expect, it } from "vitest";

import { render } from "@tests/utils/render";

import Center from "./Center.vue";

describe("Center (02.02)", () => {
  it("centres across at the text measure by default", () => {
    const wrapper = render(Center, { slots: { default: "<p>Text</p>" } });
    expect(wrapper.get(".center").attributes("data-axis")).toBe("across");
    expect(wrapper.get(".center-body").attributes("data-measure")).toBe("text");
  });

  it("centres across and down, at the form measure", () => {
    const wrapper = render(Center, { props: { axis: "both", measure: "form" } });
    expect(wrapper.get(".center").attributes("data-axis")).toBe("both");
    expect(wrapper.get(".center-body").attributes("data-measure")).toBe("form");
  });
});
