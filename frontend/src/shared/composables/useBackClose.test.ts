import { afterEach, describe, expect, it, vi } from "vitest";
import { effectScope, nextTick, ref } from "vue";

import { useBackClose } from "./useBackClose";

afterEach(() => history.replaceState(null, ""));

describe("useBackClose (08.01, 08.05)", () => {
  it("adds an entry on open and closes the layer on back", async () => {
    const open = ref(false);
    const close = vi.fn(() => (open.value = false));
    const scope = effectScope();
    scope.run(() => useBackClose(open, close, { enabled: ref(true) }));
    history.replaceState({ position: 3 }, "");
    open.value = true;
    await nextTick();
    expect(history.state).toMatchObject({ position: 3, tcfLayer: expect.any(String) });
    history.replaceState({ position: 3 }, "");
    window.dispatchEvent(new PopStateEvent("popstate"));
    expect(close).toHaveBeenCalledOnce();
    scope.stop();
  });

  it("takes its entry off when closed another way", async () => {
    const back = vi.spyOn(history, "back").mockImplementation(() => undefined);
    const open = ref(false);
    const scope = effectScope();
    scope.run(() => useBackClose(open, vi.fn(), { enabled: ref(true) }));
    open.value = true;
    await nextTick();
    open.value = false;
    await nextTick();
    expect(back).toHaveBeenCalledOnce();
    back.mockRestore();
    scope.stop();
  });

  it("does nothing where it is not enabled (desktop)", async () => {
    const push = vi.spyOn(history, "pushState");
    const open = ref(false);
    const scope = effectScope();
    scope.run(() => useBackClose(open, vi.fn(), { enabled: ref(false) }));
    open.value = true;
    await nextTick();
    expect(push).not.toHaveBeenCalled();
    push.mockRestore();
    scope.stop();
  });
});
