import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";

import { DENSITY_KEY, useDensityStore } from "./density.store";

// A guest's device preference.
const stored = `portal:pref:guest:${DENSITY_KEY}`;

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.density;
  setActivePinia(createPinia());
});

describe("density store", () => {
  it("is default without data-density", () => {
    expect(useDensityStore().density).toBe("default");
    expect(document.documentElement.dataset.density).toBeUndefined();
  });

  it("FE-SDK-004 sets data-density and keeps the choice on this device", async () => {
    const store = useDensityStore();
    store.setDensity("compact");
    await nextTick();
    expect(document.documentElement.dataset.density).toBe("compact");
    expect(localStorage.getItem(stored)).toBe('"compact"');
    store.setDensity("default");
    await nextTick();
    expect(document.documentElement.dataset.density).toBeUndefined();
    expect(localStorage.getItem(stored)).toBe('"default"');
  });

  it("reads the stored density and ignores unknown values", () => {
    localStorage.setItem(stored, '"comfortable"');
    expect(useDensityStore().density).toBe("comfortable");
    setActivePinia(createPinia());
    localStorage.setItem(stored, '"huge"');
    expect(useDensityStore().density).toBe("default");
  });
});
