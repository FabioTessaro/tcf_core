<script setup lang="ts">
// Not found (FE-SHELL-005): unknown addresses, and app routes the user may
// not open (FE-SHELL-002), alike: the portal doesn't say which. The way back
// leads to the launcher.
import { useI18n } from "vue-i18n";

import { Icon } from "@shared/components/primitives";

const { t } = useI18n();
</script>

<template>
  <section class="not-found" aria-labelledby="not-found-title">
    <Icon name="search_off" size="3xl" />
    <h1 id="not-found-title" class="not-found-title">
      {{ t("tcf_core.launcher.not_found.title") }}
    </h1>
    <p class="not-found-text">{{ t("tcf_core.launcher.not_found.text") }}</p>
    <RouterLink class="not-found-back" :to="{ name: 'launcher' }">
      {{ t("tcf_core.launcher.not_found.back") }}
    </RouterLink>
  </section>
</template>

<style scoped lang="scss" src="./NotFoundView.scss"></style>
