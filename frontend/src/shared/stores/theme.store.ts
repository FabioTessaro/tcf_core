// The theme (guide 105): the user's preference, light, dark or system (the
// default), kept in local storage; the resolved theme is set on the root as
// data-theme, which switches the colour tokens.
import { defineStore } from "pinia";
import { computed, ref, watchEffect } from "vue";

import { useMediaQuery } from "@shared/composables";
import { storageKeys } from "@shared/constants";

export const themePreferences = ["system", "light", "dark"] as const;
export type ThemePreference = (typeof themePreferences)[number];
export type Theme = Exclude<ThemePreference, "system">;

function stored(): ThemePreference {
  const value = localStorage.getItem(storageKeys.theme);
  return themePreferences.find((p) => p === value) ?? "system";
}

export const useThemeStore = defineStore("theme", () => {
  const preference = ref<ThemePreference>(stored());
  const systemDark = useMediaQuery("(prefers-color-scheme: dark)");
  const theme = computed<Theme>(() =>
    preference.value === "system" ? (systemDark.value ? "dark" : "light") : preference.value,
  );

  watchEffect(() => {
    document.documentElement.dataset.theme = theme.value;
    if (preference.value === "system") localStorage.removeItem(storageKeys.theme);
    else localStorage.setItem(storageKeys.theme, preference.value);
  });

  function setPreference(value: ThemePreference): void {
    preference.value = value;
  }

  return { preference, theme, setPreference };
});
