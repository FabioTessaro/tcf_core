// The theme (guide 105): the user's preference, light, dark or system (the
// default), kept on the account with a copy on this device, so the sign-in
// pages use it too (FE-SDK-004). The resolved theme is set on the root as
// data-theme, which switches the colour tokens.
import { defineStore } from "pinia";
import { computed, watchEffect } from "vue";

import { useMediaQuery, usePreference } from "@shared/composables";

export const themePreferences = ["system", "light", "dark"] as const;
export type ThemePreference = (typeof themePreferences)[number];
export type Theme = Exclude<ThemePreference, "system">;

export const THEME_KEY = "tcf_core.appearance.theme";

const isTheme = (value: unknown): value is ThemePreference =>
  themePreferences.some((p) => p === value);

export const useThemeStore = defineStore("theme", () => {
  const preference = usePreference<ThemePreference>(THEME_KEY, "system", {
    validate: isTheme,
    copyToDevice: true,
  });
  const systemDark = useMediaQuery("(prefers-color-scheme: dark)");
  const theme = computed<Theme>(() =>
    preference.value === "system" ? (systemDark.value ? "dark" : "light") : preference.value,
  );

  watchEffect(() => {
    document.documentElement.dataset.theme = theme.value;
  });

  function setPreference(value: ThemePreference): void {
    preference.value = value;
  }

  return { preference, theme, setPreference };
});
