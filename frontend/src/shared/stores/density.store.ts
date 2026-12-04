// Density (01.03): compact, default or comfortable, kept in local storage and
// set on the root as data-density (absent for the default), which switches
// the density tokens and, on desktop, the compact type sizes. Phones always
// use comfortable control heights.
import { defineStore } from "pinia";
import { ref, watchEffect } from "vue";

import { storageKeys } from "@shared/constants";

export const densities = ["compact", "default", "comfortable"] as const;
export type Density = (typeof densities)[number];

function stored(): Density {
  const value = localStorage.getItem(storageKeys.density);
  return densities.find((d) => d === value) ?? "default";
}

export const useDensityStore = defineStore("density", () => {
  const density = ref<Density>(stored());

  watchEffect(() => {
    const root = document.documentElement;
    if (density.value === "default") {
      delete root.dataset.density;
      localStorage.removeItem(storageKeys.density);
    } else {
      root.dataset.density = density.value;
      localStorage.setItem(storageKeys.density, density.value);
    }
  });

  function setDensity(value: Density): void {
    density.value = value;
  }

  return { density, setDensity };
});
