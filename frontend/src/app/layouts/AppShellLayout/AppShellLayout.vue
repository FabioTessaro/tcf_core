<script setup lang="ts">
// The layout of every app's pages (guide 102): the page shell with a top bar
// (the logo back to the launcher, the app's title, the language and user
// menus), the app's side bar from its manifest's navigation, and the page.
// Entries whose roles the user lacks are left out (UX only: every API checks,
// FE-SHELL-002). Phones get a title bar whose menu button opens the side bar
// as a drawer. The layout fetches no data.
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute } from "vue-router";

import { saveAccountLanguage } from "@/platform/account";
import { hasAnyRole, type AppManifest, type NavGroup, type NavItem } from "@sdk";
import { PageShell } from "@shared/components/layout";
import {
  LanguageMenu,
  SideBar,
  TitleBar,
  type SideBarLink,
  type SideBarSection,
} from "@shared/components/navigation";
import { Logo } from "@shared/components/primitives";
import { boot } from "@shared/frappe";

import type { IconName } from "@/icon-names";

import { manifests } from "../../providers/app-registry";
import { useLanguage } from "../../providers/language";
import UserMenu from "../UserMenu";

const props = withDefaults(defineProps<{ apps?: readonly AppManifest[] }>(), {
  apps: () => manifests,
});

const { t } = useI18n();
const route = useRoute();
const { options, current: language } = useLanguage((code) => saveAccountLanguage({ code }));
const drawer = ref(false);

const roles = computed(() => boot.session?.roles ?? []);

/** The app whose base path holds the current route. */
const app = computed(() =>
  props.apps.find(
    (manifest) =>
      route.path === manifest.basePath || route.path.startsWith(`${manifest.basePath}/`),
  ),
);

const isGroup = (entry: NavItem | NavGroup): entry is NavGroup => "items" in entry;

function link(item: NavItem): SideBarLink {
  return {
    key: item.to,
    label: t(item.label),
    icon: item.icon as IconName | undefined,
    to: { name: item.to },
  };
}

const allowed = (item: NavItem): boolean => hasAnyRole(roles.value, item.roles);

/** Loose entries first, in one unlabelled section; then each group with what the user may open. */
const sections = computed<SideBarSection[]>(() => {
  const navigation = app.value?.navigation ?? [];
  const loose = navigation.filter((entry) => !isGroup(entry)) as NavItem[];
  const groups = navigation.filter(isGroup);
  return [
    { items: loose.filter(allowed).map(link) },
    ...groups.map((group) => ({
      label: t(group.label),
      items: group.items.filter(allowed).map(link),
    })),
  ].filter((section) => section.items.length > 0);
});

/** The navigation entry of the page: the deepest matched route a link points to. */
const currentKey = computed(() => {
  const keys = new Set(sections.value.flatMap((section) => section.items.map((item) => item.key)));
  const names = route.matched.map((record) => record.name).filter((name) => name !== undefined);
  return [...names]
    .reverse()
    .map(String)
    .find((name) => keys.has(name));
});

const appTitle = computed(() => (app.value ? t(app.value.title) : ""));
const pageTitle = computed(() =>
  typeof route.meta.title === "string" ? t(route.meta.title) : appTitle.value,
);
</script>

<template>
  <PageShell class="app-shell" :main-label="pageTitle">
    <template #header>
      <header class="app-shell-bar">
        <div class="app-shell-bar-start">
          <RouterLink class="app-shell-home" :to="{ name: 'launcher' }">
            <Logo class="app-shell-logo" variant="symbol" />
          </RouterLink>
          <span class="app-shell-title">{{ appTitle }}</span>
        </div>
        <div class="app-shell-bar-end">
          <LanguageMenu v-model="language" :languages="options" />
          <UserMenu />
        </div>
      </header>
    </template>
    <template #phone-header>
      <TitleBar :title="pageTitle" leading="menu" @menu="drawer = true" />
    </template>
    <template #nav="{ tablet }">
      <SideBar
        v-model:drawer="drawer"
        :sections="sections"
        :label="appTitle"
        :current="currentKey"
        :collapsed="tablet"
      />
    </template>
    <div class="app-shell-page">
      <RouterView />
    </div>
  </PageShell>
</template>

<style scoped lang="scss" src="./AppShellLayout.scss"></style>
