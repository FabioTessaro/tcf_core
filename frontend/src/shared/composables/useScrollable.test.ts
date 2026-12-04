import { describe, expect, it } from "vitest";
import { effectScope, nextTick, ref } from "vue";

import { useScrollable } from "./useScrollable";

describe("useScrollable", () => {
  it("is true while the content overflows the element", async () => {
    const element = document.createElement("div");
    document.body.append(element);
    let scrollHeight = 100;
    Object.defineProperty(element, "clientHeight", { value: 200, configurable: true });
    Object.defineProperty(element, "scrollHeight", { get: () => scrollHeight, configurable: true });
    const target = ref<HTMLElement>();
    const scope = effectScope();
    const result = scope.run(() => useScrollable(target));
    target.value = element;
    await nextTick();
    expect(result?.scrollable.value).toBe(false);
    scrollHeight = 600;
    result?.measure();
    expect(result?.scrollable.value).toBe(true);
    target.value = undefined;
    await nextTick();
    scope.stop();
    element.remove();
  });
});
