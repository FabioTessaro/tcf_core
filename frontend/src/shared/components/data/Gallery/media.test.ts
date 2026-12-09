import { describe, expect, it } from "vitest";

import { justifyRows, mediaKey, mediaName } from "./media";

describe("media helpers (11)", () => {
  it("names and keys an item", () => {
    expect(mediaName({ src: "a.png", alt: "Plenum, upper" })).toBe("Plenum, upper");
    expect(mediaName({ src: "a.png", alt: "x", title: "Plenum" })).toBe("Plenum");
    expect(mediaKey({ src: "a.png", alt: "x" })).toBe("a.png");
    expect(mediaKey({ key: 7, src: "a.png", alt: "x" })).toBe(7);
  });

  it("justified rows keep one height and fill the width; the last row does not stretch", () => {
    // At 100 tall: 150 + 100 + 150 = 400 ≥ 380 less two gaps of 10 → the row shrinks.
    const rows = justifyRows([1.5, 1, 1.5, 0.75], 380, 100, 10);
    expect(rows).toHaveLength(2);
    expect(rows[0]?.items).toEqual([0, 1, 2]);
    expect(rows[0]?.height).toBeCloseTo(90);
    expect(rows[1]).toEqual({ items: [3], height: 100 });
  });
});
