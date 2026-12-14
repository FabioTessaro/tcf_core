// Every story renders as in the portal: the global styles, Pinia, the core
// strings, the theme and density stores driven by the toolbar, the hosts of
// dialogs, tooltips and toasts, and an in-memory router so links with `to`
// render and navigate without leaving the story.
import "../src/styles/main.scss";

import { setup, type Preview } from "@storybook/vue3-vite";
import { createPinia } from "pinia";
import { createI18n } from "vue-i18n";
import { createMemoryHistory, createRouter } from "vue-router";

import en from "../src/shared/i18n/locales/en.json";
import { applyLanguage, pluralRules } from "../src/shared/i18n";
import {
  densities,
  themePreferences,
  useDensityStore,
  useThemeStore,
  type Density,
  type ThemePreference,
} from "../src/shared/stores";
import { breakpoints } from "../tailwind.preset";
import { ToastRegion } from "../src/shared/components/feedback";
import { DialogHost, HotkeysHelp, TooltipHost } from "../src/shared/components/overlays";
import { PageMenuHost } from "../src/shared/components/overlays";

const pinia = createPinia();
const i18n = createI18n({
  legacy: false,
  locale: "en",
  messages: { en },
  pluralRules: pluralRules(["en"]),
});

// Any path matches one empty route: stories show where a link goes in the
// address only (the current route is what `current` props are fed from).
const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: "/:path(.*)*", component: { render: () => null } }],
});

setup((app) => {
  app.use(pinia);
  app.use(i18n);
  app.use(router);
});
applyLanguage("en");

// Viewports at each device class (01.04): a width inside each range.
const px = (em: string) => Math.round(parseFloat(em) * 16);
const viewport = (name: string, width: number, height: number) => ({
  name,
  styles: { width: `${width}px`, height: `${height}px` },
  type:
    width < px(breakpoints.tablet)
      ? "mobile"
      : width < px(breakpoints.desktop)
        ? "tablet"
        : "desktop",
});

const preview: Preview = {
  globalTypes: {
    theme: {
      description: "Theme",
      toolbar: { title: "Theme", icon: "mirror", items: [...themePreferences], dynamicTitle: true },
    },
    density: {
      description: "Density",
      toolbar: { title: "Density", icon: "component", items: [...densities], dynamicTitle: true },
    },
  },
  initialGlobals: { theme: "light", density: "default" },
  decorators: [
    (story, context) => {
      useThemeStore(pinia).setPreference(context.globals.theme as ThemePreference);
      useDensityStore(pinia).setDensity(context.globals.density as Density);
      return story();
    },
    // The app's hosts for layers opened from code, as in App.vue.
    () => ({
      components: { DialogHost, HotkeysHelp, TooltipHost, ToastRegion, PageMenuHost },
      template: `<story /><DialogHost /><HotkeysHelp /><TooltipHost /><ToastRegion /><PageMenuHost />`,
    }),
  ],
  parameters: {
    layout: "padded",
    backgrounds: { disable: true },
    controls: { expanded: true },
    viewport: {
      options: {
        phone: viewport("Phone", 375, 812),
        tablet: viewport("Tablet", 820, 1180),
        desktop: viewport("Desktop", 1280, 800),
        wide: viewport("Wide", 1680, 1050),
      },
    },
    a11y: { test: "error" },
  },
};

export default preview;
