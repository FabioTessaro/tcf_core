import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import { storageKeys } from "@shared/constants";
import { fakeMatchMedia } from "@tests/utils/render";

import { useThemeStore } from "./theme.store";

const dark = "(prefers-color-scheme: dark)";
let media: ReturnType<typeof fakeMatchMedia>;

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  media = fakeMatchMedia();
  vi.stubGlobal("matchMedia", media.matchMedia);
  setActivePinia(createPinia());
});
afterEach(() => vi.unstubAllGlobals());

describe("theme store", () => {
  it("follows the system by default and sets data-theme", async () => {
    const store = useThemeStore();
    expect(store.preference).toBe("system");
    expect(document.documentElement.dataset.theme).toBe("light");
    media.set(dark, true);
    await nextTick();
    expect(store.theme).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("keeps an explicit preference, and forgets it when back to system", async () => {
    const store = useThemeStore();
    store.setPreference("dark");
    await nextTick();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem(storageKeys.theme)).toBe("dark");
    store.setPreference("system");
    await nextTick();
    expect(localStorage.getItem(storageKeys.theme)).toBeNull();
  });

  it("reads the stored preference and ignores unknown values", () => {
    localStorage.setItem(storageKeys.theme, "dark");
    expect(useThemeStore().theme).toBe("dark");
    setActivePinia(createPinia());
    localStorage.setItem(storageKeys.theme, "sepia");
    expect(useThemeStore().preference).toBe("system");
  });
});
