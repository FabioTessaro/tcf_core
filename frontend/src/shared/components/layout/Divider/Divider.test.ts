import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";

import Divider from "./Divider.vue";

describe("Divider (06.03)", () => {
  it("is decorative by default", async () => {
    const wrapper = render(Divider);
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.attributes("role")).toBe("none");
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("a thematic break is an <hr>; a vertical one a separator", () => {
    expect(render(Divider, { props: { decorative: false } }).element.tagName).toBe("HR");
    const vertical = render(Divider, { props: { decorative: false, orientation: "vertical" } });
    expect(vertical.attributes("role")).toBe("separator");
    expect(vertical.attributes("aria-orientation")).toBe("vertical");
  });

  it("shows a label at the centre or the start", () => {
    const wrapper = render(Divider, { props: { label: "or" } });
    expect(wrapper.text()).toBe("or");
    expect(wrapper.attributes("data-label-position")).toBe("center");
    const section = render(Divider, {
      props: { label: "Delivery", labelPosition: "start", decorative: false },
    });
    expect(section.attributes("role")).toBe("separator");
    expect(section.attributes("aria-label")).toBe("Delivery");
  });
});
