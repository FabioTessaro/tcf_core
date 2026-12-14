import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Spinner from "./Spinner.vue";

describe("Spinner (03.15)", () => {
  it("is a status named 'Loading…' by default, with three slashes over their tracks", async () => {
    const wrapper = render(Spinner);
    const status = wrapper.get("[role='status']");
    expect(status.attributes("aria-label")).toBe(tk("common.loading"));
    // Each slash: a dim track and the lit copy that fills over it.
    expect(wrapper.findAll(".spinner-track")).toHaveLength(3);
    expect(wrapper.findAll(".spinner-lit")).toHaveLength(3);
    expect(status.attributes("data-size")).toBe("m");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("names what is loading", () => {
    const wrapper = render(Spinner, { props: { label: "Loading test results" } });
    expect(wrapper.get("[role='status']").attributes("aria-label")).toBe("Loading test results");
  });

  it("is silent inside a control that is aria-busy", () => {
    const span = render(Spinner, { props: { decorative: true } }).get("span");
    expect(span.attributes("role")).toBeUndefined();
    expect(span.attributes("aria-hidden")).toBe("true");
  });

  it("takes its size, tone and the immediate option", () => {
    const span = render(Spinner, { props: { size: "l", tone: "current", immediate: true } }).get(
      "span",
    );
    expect(span.attributes("data-size")).toBe("l");
    expect(span.attributes("data-tone")).toBe("current");
    expect(span.attributes("data-immediate")).toBe("true");
  });
});
