import { describe, expect, it } from "vitest";

import { render } from "@tests/utils/render";

import Spacer from "./Spacer.vue";

describe("Spacer (02.09)", () => {
  it("is silent and flexible by default", () => {
    const spacer = render(Spacer).get("span");
    expect(spacer.attributes("aria-hidden")).toBe("true");
    expect(spacer.attributes("role")).toBeUndefined();
    expect(spacer.attributes("data-size")).toBeUndefined();
  });

  it("is fixed at a spacing token", () => {
    expect(
      render(Spacer, { props: { size: "6" } })
        .get("span")
        .attributes("data-size"),
    ).toBe("6");
  });
});
