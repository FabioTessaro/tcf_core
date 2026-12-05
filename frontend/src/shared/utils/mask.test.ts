import { describe, expect, it } from "vitest";

import {
  applyMask,
  caretAfter,
  isDigitMask,
  maskRemainder,
  parseMask,
  slotCharsBefore,
} from "./mask";

const part = parseMask("TCF-AAA-9999");
const date = parseMask("99/99/9999");

describe("mask: patterns", () => {
  it("parses slots, fixed characters and escapes", () => {
    expect(parseMask("9a#*A\\9")).toEqual([
      { kind: "digit", upper: false },
      { kind: "letter", upper: false },
      { kind: "alnum", upper: true },
      { kind: "alnum", upper: false },
      { kind: "letter", upper: true },
      { kind: "literal", char: "9" },
    ]);
    expect(isDigitMask(date)).toBe(true);
    expect(isDigitMask(part)).toBe(false);
  });
});

describe("mask: fitting text", () => {
  it("types the fixed characters for the user", () => {
    expect(applyMask("inl", part)).toEqual({ masked: "TCF-INL", raw: "INL", complete: false });
    expect(applyMask("inl", part, true).masked).toBe("TCF-INL-");
    expect(applyMask("INL0420", part)).toEqual({
      masked: "TCF-INL-0420",
      raw: "INL0420",
      complete: true,
    });
  });

  it("cleans pasted text and keeps typed fixed characters", () => {
    expect(applyMask("TCF-INL-0420", part).raw).toBe("INL0420");
    expect(applyMask("28 11 2026", date).masked).toBe("28/11/2026");
    expect(applyMask("28/1", date, true).masked).toBe("28/1");
    expect(applyMask("", date, true)).toEqual({ masked: "", raw: "", complete: false });
    expect(applyMask("x", parseMask("")).complete).toBe(false);
  });

  it("shows the slots still empty", () => {
    expect(maskRemainder("TCF-INL-04", part)).toBe("__");
    expect(maskRemainder("", date)).toBe("__/__/____");
  });

  it("puts the caret after the typed characters, past separators", () => {
    const masked = applyMask("2811", date, true).masked;
    expect(masked).toBe("28/11/");
    expect(caretAfter(4, masked, date)).toBe(6);
    expect(caretAfter(2, masked, date)).toBe(3);
    expect(caretAfter(0, "TCF-", part)).toBe(4);
    expect(caretAfter(9, "28", date)).toBe(2);
    expect(slotCharsBefore("28/11/2026", 4, date)).toBe(3);
  });
});
