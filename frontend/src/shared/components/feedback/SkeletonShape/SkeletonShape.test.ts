import { describe, expect, it } from "vitest";

import { render } from "@tests/utils/render";

import SkeletonShape from "./SkeletonShape.vue";

describe("SkeletonShape (03.14)", () => {
  it("is a hidden line by default", () => {
    const shape = render(SkeletonShape).get("span");
    expect(shape.attributes("aria-hidden")).toBe("true");
    expect(shape.attributes("data-shape")).toBe("line");
  });

  it("takes the content's size", () => {
    const block = render(SkeletonShape, {
      props: { shape: "block", width: "60%", height: "120px" },
    }).get("span");
    expect(block.attributes("style")).toContain("width: 60%");
    expect(block.attributes("style")).toContain("height: 120px");
    const square = render(SkeletonShape, { props: { shape: "square", height: "2rem" } }).get(
      "span",
    );
    expect(square.attributes("style")).toContain("width: 2rem");
  });

  it("has an on-dark variant", () => {
    expect(
      render(SkeletonShape, { props: { onDark: true } })
        .get("span")
        .attributes("data-on-dark"),
    ).toBe("true");
  });
});
