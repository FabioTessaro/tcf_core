import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";

import Icon from "./Icon.vue";

describe("Icon (FE-ICON-004)", () => {
  it("renders the glyph class of its name, outline and 20 px by default", () => {
    const icon = render(Icon, { props: { name: "home" } }).get("span");
    expect(icon.classes()).toEqual(expect.arrayContaining(["ms", "ms-home"]));
    expect(icon.classes()).not.toContain("ms-filled");
    expect(icon.attributes("data-size")).toBe("l");
  });

  it("fills and sizes on request", () => {
    const icon = render(Icon, { props: { name: "folder", filled: true, size: "s" } }).get("span");
    expect(icon.classes()).toContain("ms-filled");
    expect(icon.attributes("data-size")).toBe("s");
  });

  it("is hidden from assistive technology without a label", async () => {
    const wrapper = render(Icon, { props: { name: "home" } });
    expect(wrapper.get("span").attributes("aria-hidden")).toBe("true");
    expect(wrapper.get("span").attributes("role")).toBeUndefined();
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("is an image with its label as accessible name", async () => {
    const wrapper = render(Icon, { props: { name: "warning", label: "Near limit" } });
    const icon = wrapper.get("span");
    expect(icon.attributes("role")).toBe("img");
    expect(icon.attributes("aria-label")).toBe("Near limit");
    expect(icon.attributes("aria-hidden")).toBeUndefined();
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });
});
