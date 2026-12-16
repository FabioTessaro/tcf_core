import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import { resetPreferences, startAccountPreferences } from "@shared/composables";
import { fakeMatchMedia } from "@tests/utils/render";

import { THEME_KEY, useThemeStore } from "./theme.store";

const copy = `portal:pref:${THEME_KEY}`;

const dark = "(prefers-color-scheme: dark)";
let media: ReturnType<typeof fakeMatchMedia>;

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  media = fakeMatchMedia();
  vi.stubGlobal("matchMedia", media.matchMedia);
  setActivePinia(createPinia());
});
afterEach(() => {
  vi.unstubAllGlobals();
  resetPreferences();
});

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

  it("a guest's choice stays on this device", async () => {
    const store = useThemeStore();
    store.setPreference("dark");
    await nextTick();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem(copy)).toBe('"dark"');
  });

  it("FE-SDK-004 a signed-in choice goes to the account, with a copy on the device", async () => {
    const save = vi.fn(() => Promise.resolve());
    startAccountPreferences({ user: "u@example.com", values: { [THEME_KEY]: "dark" }, save });
    const store = useThemeStore();
    expect(store.theme).toBe("dark");
    store.setPreference("light");
    await nextTick();
    expect(localStorage.getItem(copy)).toBe('"light"');
    vi.useFakeTimers();
    store.setPreference("system");
    await nextTick();
    await vi.runAllTimersAsync();
    vi.useRealTimers();
    expect(save).toHaveBeenLastCalledWith({ [THEME_KEY]: "system" }, { keepalive: false });
  });

  it("reads the stored preference and ignores unknown values", () => {
    localStorage.setItem(copy, '"dark"');
    expect(useThemeStore().theme).toBe("dark");
    setActivePinia(createPinia());
    localStorage.setItem(copy, '"sepia"');
    expect(useThemeStore().preference).toBe("system");
  });
});
