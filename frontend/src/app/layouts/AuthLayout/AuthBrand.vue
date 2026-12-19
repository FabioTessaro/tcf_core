<script setup lang="ts">
// The brand block of the sign-in pages (private part of AuthLayout): kicker
// (the portal's name from Core Settings, or "Portal"),
// the portal's motto ("Built to the same tolerance."; the public website has
// its own), the lead and the build. Each piece can be left out.
import { useI18n } from "vue-i18n";

import { portalName } from "@shared/frappe";

import AuthMeta from "./AuthMeta.vue";

withDefaults(defineProps<{ lead?: boolean; meta?: boolean; kicker?: boolean }>(), {
  lead: true,
  meta: true,
  kicker: true,
});

const { t } = useI18n();
</script>

<template>
  <div class="auth-brand">
    <div class="auth-brand-words">
      <p v-if="kicker" class="auth-brand-kicker">
        <span class="auth-brand-slash" aria-hidden="true">/</span>
        {{ portalName(t("tcf_core.auth.brand.kicker")) }}
      </p>
      <p class="auth-brand-motto">{{ t("tcf_core.auth.brand.motto") }}</p>
      <p v-if="lead" class="auth-brand-lead">{{ t("tcf_core.auth.brand.lead") }}</p>
    </div>
    <AuthMeta v-if="meta" class="auth-brand-meta" />
  </div>
</template>

<style scoped lang="scss" src="./AuthBrand.scss"></style>
