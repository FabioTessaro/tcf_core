import { describe, expect, it } from "vitest";

import { render } from "@tests/utils/render";

import TrianglePattern from "./TrianglePattern.vue";
import { triangles } from "./triangles";

describe("TrianglePattern", () => {
  it("is decorative: hidden from assistive technology, drawn in currentColor", () => {
    const wrapper = render(TrianglePattern);
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.findAll("polygon").length).toBeGreaterThan(0);
    expect(wrapper.find("polygon").attributes("fill")).toBe("currentColor");
  });
});

describe("triangles", () => {
  const options = { columns: 4, rows: 3, cell: 10, seed: 7, min: 0.02, max: 0.1 };

  it("covers the grid with two triangles per cell, the same every time", () => {
    const shapes = triangles(options);
    expect(shapes).toHaveLength(24);
    expect(triangles(options)).toEqual(shapes);
    expect(triangles({ ...options, seed: 8 })).not.toEqual(shapes);
  });

  it("keeps shades within the range", () => {
    for (const { shade } of triangles(options)) {
      expect(shade).toBeGreaterThanOrEqual(0.02);
      expect(shade).toBeLessThanOrEqual(0.1);
    }
  });
});
