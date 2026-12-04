import { describe, expect, it } from "vitest";
import { h } from "vue";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";

import Stack from "./Stack.vue";

describe("Stack (02.11)", () => {
  it("puts items one under another with a 16 px gap by default", () => {
    const stack = render(Stack, { slots: { default: "<p>A</p><p>B</p>" } }).get(".stack");
    expect(stack.element.tagName).toBe("DIV");
    expect(stack.attributes("data-gap")).toBe("4");
    expect(stack.attributes("data-align")).toBe("stretch");
  });

  it("is a list of similar items, with dividers", async () => {
    const wrapper = render(Stack, {
      props: { as: "ul", dividers: true, gap: "6", align: "start" },
      slots: { default: () => [h("li", "One"), h("li", "Two")] },
    });
    const list = wrapper.get("ul");
    expect(list.attributes("data-dividers")).toBe("true");
    expect(list.attributes("data-gap")).toBe("6");
    expect(list.attributes("data-align")).toBe("start");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });
});
