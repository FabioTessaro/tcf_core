import { afterEach, describe, expect, it } from "vitest";

import { tokenMs, tokenPx } from "./tokens";

const root = document.documentElement;

afterEach(() => root.removeAttribute("style"));

describe("tokens: design tokens read from script", () => {
  it("reads durations in ms and s", () => {
    root.style.setProperty("--dur-test", "160ms");
    root.style.setProperty("--hold-test", "1.2s");
    root.style.setProperty("--bare-test", "40");
    expect(tokenMs("--dur-test")).toBe(160);
    expect(tokenMs("--hold-test")).toBe(1200);
    expect(tokenMs("--bare-test")).toBe(40);
  });

  it("reads lengths in rem and px", () => {
    root.style.setProperty("--space-test", "0.5rem");
    root.style.setProperty("--line-test", "3px");
    expect(tokenPx("--space-test")).toBe(8);
    expect(tokenPx("--line-test")).toBe(3);
  });

  it("falls back when a token is not set", () => {
    expect(tokenMs("--missing", 200)).toBe(200);
    expect(tokenPx("--missing", 4)).toBe(4);
  });
});
