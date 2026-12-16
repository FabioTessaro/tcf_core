// Density (01.03): compact, default or comfortable, kept on this device only
// (FE-SDK-004): compact suits a large monitor, not every device of the same
// person. Set on the root as data-density (absent for the default), which
// switches the density tokens and, on desktop, the compact type sizes. Phones
// always use comfortable control heights.
import { defineStore } from "pinia";
import { watchEffect } from "vue";

import { usePreference } from "@shared/composables";

export const densities = ["compact", "default", "comfortable"] as const;
export type Density = (typeof densities)[number];

export const DENSITY_KEY = "tcf_core.appearance.density";

const isDensity = (value: unknown): value is Density => densities.some((d) => d === value);

export const useDensityStore = defineStore("density", () => {
  const density = usePreference<Density>(DENSITY_KEY, "default", {
    scope: "device",
    validate: isDensity,
  });

  watchEffect(() => {
    const root = document.documentElement;
    if (density.value === "default") delete root.dataset.density;
    else root.dataset.density = density.value;
  });

  function setDensity(value: Density): void {
    density.value = value;
  }

  return { density, setDensity };
});
