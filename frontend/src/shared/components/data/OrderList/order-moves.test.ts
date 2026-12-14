import { describe, expect, it } from "vitest";

import { dropItems, moveItems } from "./order-moves";

const items = ["a", "b", "c", "d", "e"].map((key) => ({ key }));
const keys = (list: { key: string }[]) => list.map((item) => item.key).join("");

describe("order moves (10.03)", () => {
  it("moves one item or a block a step, keeping a block at the edge", () => {
    expect(keys(moveItems(items, new Set(["c"]), "up"))).toBe("acbde");
    expect(keys(moveItems(items, new Set(["b", "d"]), "up"))).toBe("badce");
    expect(keys(moveItems(items, new Set(["a", "c"]), "up"))).toBe("acbde");
    expect(keys(moveItems(items, new Set(["b", "e"]), "down"))).toBe("acbde");
  });

  it("moves to the top or the bottom in their own order", () => {
    expect(keys(moveItems(items, new Set(["d", "b"]), "top"))).toBe("bdace");
    expect(keys(moveItems(items, new Set(["a", "c"]), "bottom"))).toBe("bdeac");
  });

  it("drops before or after a target", () => {
    expect(keys(dropItems(items, [{ key: "e" }], "b", "before"))).toBe("aebcd");
    expect(keys(dropItems(items, [{ key: "a" }], "c", "after"))).toBe("bcade");
    expect(keys(dropItems(items, [{ key: "a" }], undefined, "inside"))).toBe("bcdea");
  });
});
