<script setup lang="ts">
// The signed-in pages' layout (launcher, not found): a top bar with the
// logo (home), the language menu and the user menu, over the content, at
// most --size-launcher-content wide. A language chosen here applies at once
// and is saved to the account (User.language), so Frappe's own texts and
// emails follow on the next request; if saving fails, the previous one
// comes back and the error shows as a toast.
import { saveAccountLanguage } from "@/platform/account";
import { LanguageMenu } from "@shared/components/navigation";
import { Logo } from "@shared/components/primitives";

import { useLanguage } from "../../providers/language";

import UserMenu from "./UserMenu.vue";

const { options, current } = useLanguage((code) => saveAccountLanguage({ code }));
</script>

<template>
  <div class="launcher-layout">
    <header class="launcher-bar">
      <RouterLink class="launcher-home" :to="{ name: 'launcher' }">
        <Logo class="launcher-logo" />
      </RouterLink>
      <div class="launcher-bar-end">
        <LanguageMenu v-model="current" :languages="options" />
        <UserMenu />
      </div>
    </header>
    <main class="launcher-main">
      <RouterView />
    </main>
  </div>
</template>

<style scoped lang="scss" src="./LauncherLayout.scss"></style>
