import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";

import { storageKeys } from "@shared/constants";

import { useDensityStore } from "./density.store";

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

  it("sets data-density and keeps the choice", async () => {
    const store = useDensityStore();
    store.setDensity("compact");
    await nextTick();
    expect(document.documentElement.dataset.density).toBe("compact");
    expect(localStorage.getItem(storageKeys.density)).toBe("compact");
    store.setDensity("default");
    await nextTick();
    expect(document.documentElement.dataset.density).toBeUndefined();
    expect(localStorage.getItem(storageKeys.density)).toBeNull();
  });

  it("reads the stored density and ignores unknown values", () => {
    localStorage.setItem(storageKeys.density, "comfortable");
    expect(useDensityStore().density).toBe("comfortable");
    setActivePinia(createPinia());
    localStorage.setItem(storageKeys.density, "huge");
    expect(useDensityStore().density).toBe("default");
  });
});
