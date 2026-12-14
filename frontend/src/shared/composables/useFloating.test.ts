import { describe, expect, it, vi } from "vitest";
import { effectScope, nextTick, ref } from "vue";

vi.mock("@floating-ui/dom", async (original) => {
  const actual = await original<typeof import("@floating-ui/dom")>();
  return {
    ...actual,
    autoUpdate: (_a: Element, _b: HTMLElement, update: () => void) => {
      update();
      return () => {};
    },
  };
});

import { useFloating } from "./useFloating";

describe("useFloating (08.06)", () => {
  it("places the floating element (fixed) while open and reports the side", async () => {
    const reference = document.createElement("button");
    const floating = document.createElement("div");
    const tip = document.createElement("span");
    floating.append(tip);
    document.body.append(reference, floating);
    const open = ref(false);
    const scope = effectScope();
    const result = scope.run(() =>
      useFloating(ref(reference), ref(floating), open, {
        placement: () => "top",
        offset: () => 8,
        arrow: ref(tip),
        matchWidth: true,
      }),
    );
    open.value = true;
    await nextTick();
    await result?.update();
    expect(floating.style.left).toMatch(/px$/);
    expect(floating.style.top).toMatch(/px$/);
    expect(floating.style.minWidth).toMatch(/px$/);
    expect(result?.placement.value).toMatch(/^(top|bottom)/);
    scope.stop();
    reference.remove();
    floating.remove();
  });
});
