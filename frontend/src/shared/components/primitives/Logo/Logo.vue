<script setup lang="ts">
// The brand's marks (FE-ICON-004), from assets/brand/: light ink on dark
// backgrounds, dark ink on light ones, following the theme unless told the
// background. The accessible name is the brand name.
import { computed } from "vue";

import lockupDark from "@/assets/brand/lockup-dark.svg";
import lockupLight from "@/assets/brand/lockup-light.svg";
import symbolDark from "@/assets/brand/symbol-dark.svg";
import symbolLight from "@/assets/brand/symbol-light.svg";
import wordmarkDark from "@/assets/brand/wordmark-dark.svg";
import wordmarkLight from "@/assets/brand/wordmark-light.svg";
import { useTexts } from "@shared/composables";
import { useThemeStore } from "@shared/stores";

import type { LogoProps } from "./Logo.types";

const props = withDefaults(defineProps<LogoProps>(), {
  variant: "lockup",
  on: "auto",
  decorative: false,
});

// Files are named after the background they sit on.
const files = {
  lockup: { light: lockupLight, dark: lockupDark },
  wordmark: { light: wordmarkLight, dark: wordmarkDark },
  symbol: { light: symbolLight, dark: symbolDark },
} as const;

const { t } = useTexts(() => props.texts);
const theme = useThemeStore();
const background = computed(() => (props.on === "auto" ? theme.theme : props.on));
const src = computed(() => files[props.variant][background.value]);
</script>

<template>
  <img
    class="logo"
    :src="src"
    :alt="props.decorative ? '' : t('common.brand')"
    :data-variant="props.variant"
  />
</template>

<style scoped lang="scss" src="./Logo.scss"></style>
