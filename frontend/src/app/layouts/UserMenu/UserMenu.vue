<script setup lang="ts">
// The user menu (top bar of the signed-in layouts): the avatar and first name
// open the name and email, the theme (light, dark, auto: the system's) and
// sign out.
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";

import { useSignOut } from "@/platform/auth";
import { Menu, type MenuItem } from "@shared/components/overlays";
import { Avatar } from "@shared/components/primitives";
import { boot } from "@shared/frappe";
import { useThemeStore, type ThemePreference } from "@shared/stores";

import type { IconName } from "@/icon-names";

const { t } = useI18n();
const router = useRouter();
const theme = useThemeStore();
const { signOut } = useSignOut();

const user = boot.session?.user ?? "";
const name = boot.session?.full_name || user;
const firstName = name.split(" ")[0] ?? name;

const themes: { value: ThemePreference; key: string; icon: IconName }[] = [
  { value: "light", key: "light", icon: "light_mode" },
  { value: "dark", key: "dark", icon: "dark_mode" },
  { value: "system", key: "auto", icon: "brightness_auto" },
];

const items = computed<MenuItem[]>(() => [
  {
    key: "theme",
    kind: "group",
    label: t("common.shell.user.theme"),
    items: themes.map((option) => ({
      key: option.value,
      kind: "radio",
      label: t(`common.shell.user.${option.key}`),
      icon: option.icon,
      checked: theme.preference === option.value,
      run: () => theme.setPreference(option.value),
    })),
  },
  { kind: "separator", key: "end" },
  {
    key: "sign-out",
    label: t("common.shell.user.sign_out"),
    icon: "logout",
    run: () => void signOut(router.resolve({ name: "login" }).href),
  },
]);
</script>

<template>
  <div class="user-menu">
    <Menu :items="items" :label="t('common.shell.user.menu', { name })" placement="bottom-end">
      <template #trigger="{ props: trigger }">
        <button
          v-bind="trigger"
          type="button"
          class="user-menu-trigger"
          :aria-label="t('common.shell.user.menu', { name })"
        >
          <Avatar :name="name" size="s" decorative />
          <span class="user-menu-name">{{ firstName }}</span>
        </button>
      </template>
      <template #header>
        <div class="user-menu-head">
          <span class="user-menu-full">{{ name }}</span>
          <span class="user-menu-email">{{ user }}</span>
        </div>
      </template>
    </Menu>
  </div>
</template>

<style scoped lang="scss" src="./UserMenu.scss"></style>
