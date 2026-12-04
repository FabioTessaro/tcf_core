import { describe, expect, it } from "vitest";
import { h } from "vue";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";

import Section from "./Section.vue";

describe("Section (02.08)", () => {
  it("is an h2 with an optional description, not a landmark without actions", async () => {
    const wrapper = render(Section, {
      props: { title: "Geometry", description: "Envelope and mass." },
      slots: { default: "<p>Body</p>" },
    });
    expect(wrapper.get("h2").text()).toBe("Geometry");
    expect(wrapper.get(".section-description").text()).toBe("Envelope and mass.");
    expect(wrapper.get("section").attributes("aria-labelledby")).toBeUndefined();
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("with actions is a region named by its title", async () => {
    const wrapper = render(Section, {
      props: { title: "Owners" },
      slots: { actions: () => h("button", "Add owner"), default: "<p>Body</p>" },
    });
    const section = wrapper.get("section");
    const title = wrapper.get(`#${section.attributes("aria-labelledby")}`);
    expect(title.text()).toBe("Owners");
    expect(wrapper.get(".section-actions button").text()).toBe("Add owner");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("is an h3 as a subsection, with a divider on request", () => {
    const wrapper = render(Section, { props: { title: "Reviewers", level: 3, divider: true } });
    expect(wrapper.get("h3").text()).toBe("Reviewers");
    expect(wrapper.get("section").attributes("data-divider")).toBe("true");
  });
});
