import type { App } from "vue";

import { applyLanguage, defaultLanguage } from "@shared/i18n";
import { useDensityStore, useThemeStore } from "@shared/stores";

import { createPortalRouter } from "../router";

import { manifests } from "./app-registry";
import { installClient } from "./client";
import { installErrorHandler } from "./error-handler";
import { i18n } from "./i18n";
import { pinia } from "./pinia";
import { installPreferences } from "./preferences";

/**
 * Install the providers in order: preferences, state, appearance, strings,
 * routes, error handling, client.
 */
export function installProviders(app: App): void {
  // Before anything reads one: the theme, then every remembered layout.
  installPreferences();
  const router = createPortalRouter(manifests);
  app.use(pinia);
  // Theme and density set their root attributes as soon as they exist.
  useThemeStore(pinia);
  useDensityStore(pinia);
  app.use(i18n);
  app.use(router);
  // A key missing in the user's language still exists in the default one (FE-I18N-003).
  const translator = {
    t: i18n.global.t,
    te: (key: string) => i18n.global.te(key) || i18n.global.te(key, defaultLanguage),
  };
  installErrorHandler(app, router, translator);
  installClient(router, translator);
  applyLanguage(i18n.global.locale.value);
}
