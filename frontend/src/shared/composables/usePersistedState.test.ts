import { afterEach, describe, expect, it } from "vitest";
import { effectScope, nextTick } from "vue";

import {
  persistedKey,
  readPersisted,
  registerPersistenceSource,
  resetPersistence,
  setPersistenceScope,
  usePersistedState,
} from "./usePersistedState";

afterEach(() => {
  resetPersistence();
  localStorage.clear();
});

describe("usePersistedState (06.07, 07.07)", () => {
  it("starts from the default and remembers changes in local storage", async () => {
    const scope = effectScope();
    const state = scope.run(() => usePersistedState("splitter:parts", [40, 60]));
    expect(state?.value).toEqual([40, 60]);
    if (state) state.value = [30, 70];
    await nextTick();
    expect(JSON.parse(localStorage.getItem("portal:layout:splitter:parts") ?? "null")).toEqual([
      30, 70,
    ]);
    const again = scope.run(() => usePersistedState("splitter:parts", [40, 60]));
    expect(again?.value).toEqual([30, 70]);
    scope.stop();
  });

  it("keeps each user's state apart", () => {
    setPersistenceScope("u1");
    expect(persistedKey("sidebar")).toBe("portal:layout:u1:sidebar");
  });

  it("drops stored values that fail validation", () => {
    localStorage.setItem("portal:layout:width", '"wide"');
    const isNumber = (value: unknown): value is number => typeof value === "number";
    const scope = effectScope();
    expect(scope.run(() => usePersistedState("width", 240, { validate: isNumber }))?.value).toBe(
      240,
    );
    scope.stop();
  });

  it("reads a registered source first (a user preference), then local storage", async () => {
    const preferences = new Map<string, unknown>([["portal:layout:a", 1]]);
    registerPersistenceSource({
      read: (key) => preferences.get(key),
      write: (key, value) => preferences.set(key, value),
    });
    localStorage.setItem("portal:layout:a", "2");
    localStorage.setItem("portal:layout:b", "3");
    expect(readPersisted("a")).toBe(1);
    expect(readPersisted("b")).toBe(3);
    const scope = effectScope();
    const state = scope.run(() => usePersistedState("b", 0));
    if (state) state.value = 4;
    await nextTick();
    expect(preferences.get("portal:layout:b")).toBe(4);
    expect(localStorage.getItem("portal:layout:b")).toBe("4");
    scope.stop();
  });

  it("remembers nothing without a key", async () => {
    const scope = effectScope();
    const state = scope.run(() => usePersistedState(undefined, 1));
    if (state) state.value = 2;
    await nextTick();
    expect(localStorage.length).toBe(0);
    scope.stop();
  });
});
