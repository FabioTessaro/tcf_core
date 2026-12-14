import { describe, expect, it } from "vitest";
import { effectScope } from "vue";

import { useScrollLock } from "./useScrollLock";

describe("useScrollLock (08.04)", () => {
  it("locks the page while any lock is held, counted", () => {
    const root = document.documentElement;
    const scope = effectScope();
    const [a, b] = scope.run(() => [useScrollLock(), useScrollLock()]) ?? [];
    a?.lock();
    a?.lock();
    b?.lock();
    expect(root.hasAttribute("data-scroll-locked")).toBe(true);
    a?.unlock();
    expect(root.hasAttribute("data-scroll-locked")).toBe(true);
    b?.unlock();
    b?.unlock();
    expect(root.hasAttribute("data-scroll-locked")).toBe(false);
    b?.lock();
    scope.stop();
    expect(root.hasAttribute("data-scroll-locked")).toBe(false);
  });
});
