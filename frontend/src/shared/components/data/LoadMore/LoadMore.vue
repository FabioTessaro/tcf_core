<script setup lang="ts">
// Load more (10.02.2, 10.05.2): the paging of browsing lists. An outlined
// button (S on desktop, the default size on phones) with the count beside
// it ("40 of 240"); gone once everything is shown. The list that owns it
// moves focus to the first new item and announces how many were loaded.
import { computed } from "vue";
import { useI18n } from "vue-i18n";

import { usePhone } from "@shared/composables";
import { formatNumber } from "@shared/utils";

import { Button } from "../../primitives/Button";

import type { LoadMoreProps } from "./LoadMore.types";

const props = withDefaults(defineProps<LoadMoreProps>(), { loading: false, size: undefined });
const emit = defineEmits<{ load: [] }>();

const { t, locale } = useI18n();
const phone = usePhone();
const size = computed(() => props.size ?? (phone.value ? "m" : "s"));
const count = computed(() =>
  t("common.paginator.loadMoreCount", {
    shown: formatNumber(props.shown, locale.value),
    total: formatNumber(props.total, locale.value),
  }),
);
</script>

<template>
  <div v-if="props.shown < props.total" class="load-more">
    <Button
      :label="t('common.paginator.loadMore')"
      fill="outlined"
      severity="secondary"
      :size="size"
      :loading="props.loading"
      @click="emit('load')"
    />
    <span class="load-more-count">{{ count }}</span>
  </div>
</template>

<style scoped lang="scss" src="./LoadMore.scss"></style>
