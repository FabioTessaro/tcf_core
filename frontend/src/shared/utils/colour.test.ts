import { describe, expect, it } from "vitest";

import { contrastRatio, hexToRgb, hsvToRgb, normaliseHex, rgbToHex, rgbToHsv } from "./colour";

describe("colour (05.24)", () => {
  it("normalises HEX", () => {
    expect(normaliseHex("2450d6")).toBe("#2450D6");
    expect(normaliseHex(" #2450D6 ")).toBe("#2450D6");
    expect(normaliseHex("#245")).toBeNull();
    expect(hexToRgb("#2450D6")).toEqual({ r: 36, g: 80, b: 214 });
    expect(hexToRgb("nope")).toBeNull();
    expect(rgbToHex({ r: 36, g: 80, b: 214 })).toBe("#2450D6");
    expect(rgbToHex({ r: 300, g: -4, b: 0.4 })).toBe("#FF0000");
  });

  it("goes between RGB and HSV", () => {
    expect(rgbToHsv({ r: 255, g: 0, b: 0 })).toEqual({ h: 0, s: 1, v: 1 });
    expect(rgbToHsv({ r: 0, g: 0, b: 0 })).toEqual({ h: 0, s: 0, v: 0 });
    expect(rgbToHsv({ r: 0, g: 255, b: 0 }).h).toBe(120);
    expect(rgbToHsv({ r: 0, g: 0, b: 255 }).h).toBe(240);
    expect(rgbToHsv({ r: 255, g: 0, b: 128 }).h).toBeGreaterThan(300);
    for (const h of [0, 30, 90, 150, 210, 270, 330, 360]) {
      const rgb = hsvToRgb({ h, s: 0.8, v: 0.6 });
      expect(Math.round(rgbToHsv(rgb).h) % 360).toBe(h % 360);
    }
    expect(rgbToHex(hsvToRgb(rgbToHsv({ r: 36, g: 80, b: 214 })))).toBe("#2450D6");
  });

  it("measures contrast (WCAG)", () => {
    const white = { r: 255, g: 255, b: 255 };
    expect(contrastRatio({ r: 0, g: 0, b: 0 }, white)).toBeCloseTo(21, 0);
    expect(contrastRatio(white, white)).toBe(1);
    expect(contrastRatio({ r: 36, g: 80, b: 214 }, white)).toBeGreaterThan(4.5);
  });
});
