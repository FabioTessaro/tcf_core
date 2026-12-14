import { describe, expect, it } from "vitest";

import { filterText, keyFilterInputMode, keyFilterTest } from "./keyFilter";

describe("keyFilter (05.13)", () => {
  it("tests characters against presets and custom patterns", () => {
    expect(keyFilterTest("integer", "4")).toBe(true);
    expect(keyFilterTest("integer", "a")).toBe(false);
    expect(keyFilterTest("decimal", ",")).toBe(true);
    expect(keyFilterTest("alpha", "4")).toBe(false);
    expect(keyFilterTest("alphanumeric", "Z")).toBe(true);
    expect(keyFilterTest("hex", "g")).toBe(false);
    const global = /[A-Z]/g;
    expect(keyFilterTest(global, "A")).toBe(true);
    expect(keyFilterTest(global, "B")).toBe(true);
    expect(keyFilterTest("unknown" as never, "x")).toBe(true);
  });

  it("drops what is not allowed and counts it", () => {
    expect(filterText("12a3-4", "integer")).toEqual({ text: "1234", removed: 2 });
    expect(filterText("", "hex")).toEqual({ text: "", removed: 0 });
  });

  it("opens the right keyboard", () => {
    expect(keyFilterInputMode("integer")).toBe("numeric");
    expect(keyFilterInputMode("decimal")).toBe("decimal");
    expect(keyFilterInputMode(/[a-z]/)).toBe("text");
  });
});
