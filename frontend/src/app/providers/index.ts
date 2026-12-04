import type { App } from "vue";

import { applyLanguage } from "@shared/i18n";
import { useDensityStore, useThemeStore } from "@shared/stores";

import { createPortalRouter } from "../router";

import { manifests } from "./app-registry";
import { installErrorHandler } from "./error-handler";
import { i18n } from "./i18n";
import { pinia } from "./pinia";

/** Install the providers in order: state, appearance, strings, routes, error handling. */
export function installProviders(app: App): void {
  const router = createPortalRouter(manifests);
  app.use(pinia);
  // Theme and density set their root attributes as soon as they exist.
  useThemeStore(pinia);
  useDensityStore(pinia);
  app.use(i18n);
  app.use(router);
  installErrorHandler(app, router);
  applyLanguage(i18n.global.locale.value);
}
