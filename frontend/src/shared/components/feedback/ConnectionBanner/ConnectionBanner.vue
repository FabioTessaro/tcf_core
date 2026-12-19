<script setup lang="ts">
// Connection banner (guide 109, FE-CACHE-005): shown while the connection to
// the server is lost, at the top of every page, above dialogs; cleared when it
// returns. A warning Message (09.01), read at once as an alert, with "Try now"
// to check before the next automatic attempt; the return is announced
// politely. Presentational: the shell passes the client's connection state.
import { watch } from "vue";

import { announce, useTexts } from "@shared/composables";

import { Message } from "../Message";

import type { ConnectionBannerProps } from "./ConnectionBanner.types";

const props = defineProps<ConnectionBannerProps>();
const emit = defineEmits<{ retry: [] }>();
const { t } = useTexts(() => props.texts);

watch(
  () => props.offline,
  (offline, was) => {
    if (was && !offline) announce(t("common.connection.restored"));
  },
);
</script>

<template>
  <div v-if="props.offline" class="connection-banner">
    <Message
      severity="warning"
      :text="t('common.connection.lost')"
      :action="{ label: t('common.connection.retry'), run: () => emit('retry') }"
      :texts="props.texts"
    />
  </div>
</template>

<style scoped lang="scss" src="./ConnectionBanner.scss"></style>
