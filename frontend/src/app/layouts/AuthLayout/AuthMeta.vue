<script setup lang="ts">
// The build and place line of the sign-in pages (private part of
// AuthLayout): at the bottom of the brand column, under the card on phones.
import { useI18n } from "vue-i18n";

import { boot } from "@shared/frappe";

const { t } = useI18n();
const build = boot.build_id ?? "dev";
const year = new Date().getFullYear();
</script>

<template>
  <p class="auth-meta">
    <span>{{ t("tcf_core.auth.brand.build", { build }) }}</span>
    <span>{{ t("tcf_core.auth.brand.place") }} · {{ year }}</span>
  </p>
</template>

<style scoped lang="scss" src="./AuthMeta.scss"></style>
