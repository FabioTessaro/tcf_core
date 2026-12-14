import { describe, expect, it, vi } from "vitest";
import { effectScope, nextTick, ref } from "vue";

import { useScrollEdges } from "./useScrollEdges";

function region(size: number, content: number) {
  const node = document.createElement("div");
  Object.defineProperties(node, {
    clientHeight: { value: size },
    scrollHeight: { value: content },
    clientWidth: { value: size },
    scrollWidth: { value: content },
  });
  node.scrollBy = vi.fn() as unknown as typeof node.scrollBy;
  return node;
}

describe("useScrollEdges (06.06)", () => {
  it("tracks the start, the end and overflow as the region scrolls", async () => {
    const node = region(100, 300);
    const scope = effectScope();
    const edges = scope.run(() => useScrollEdges(ref(node)));
    await nextTick();
    expect(edges?.overflows.value).toBe(true);
    expect(edges?.atStart.value).toBe(true);
    expect(edges?.atEnd.value).toBe(false);
    node.scrollTop = 200;
    node.dispatchEvent(new Event("scroll"));
    expect(edges?.atStart.value).toBe(false);
    expect(edges?.atEnd.value).toBe(true);
    scope.stop();
  });

  it("nothing to scroll: at both ends", async () => {
    const scope = effectScope();
    const edges = scope.run(() => useScrollEdges(ref(region(100, 100))));
    await nextTick();
    expect(edges?.overflows.value).toBe(false);
    expect(edges?.atEnd.value).toBe(true);
    scope.stop();
  });

  it("pages by 90 % of the region along its axis", async () => {
    const node = region(200, 800);
    const scope = effectScope();
    const edges = scope.run(() => useScrollEdges(ref(node), "horizontal"));
    await nextTick();
    edges?.page(-1);
    expect(node.scrollBy).toHaveBeenCalledWith(expect.objectContaining({ left: -180 }));
    scope.stop();
  });
});
