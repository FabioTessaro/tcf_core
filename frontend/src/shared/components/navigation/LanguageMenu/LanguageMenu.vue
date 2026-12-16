<script setup lang="ts">
// Language menu: a small button with the active language's code that opens
// the languages to choose from, each in its own name (a sheet on phones).
// It stays visible with a single language, so the user always finds where
// the language is chosen. What a choice does (strings, cookie, account) is
// the caller's. The trigger's name starts with its visible code (WCAG
// 2.5.3), then says what it is: "EN · Language: English".
import { computed } from "vue";

import { useTexts } from "@shared/composables";

import { Menu, type MenuItem } from "../../overlays/Menu";
import { Button } from "../../primitives/Button";

import type { LanguageMenuProps } from "./LanguageMenu.types";

const props = defineProps<LanguageMenuProps>();
const emit = defineEmits<{ "update:modelValue": [code: string] }>();

const { t } = useTexts(() => props.texts);

const active = computed(
  () => props.languages.find((language) => language.code === props.modelValue) ?? null,
);

const items = computed<MenuItem[]>(() =>
  props.languages.map((language) => ({
    key: language.code,
    kind: "radio",
    label: language.name,
    checked: language.code === props.modelValue,
    run: () => {
      if (language.code !== props.modelValue) emit("update:modelValue", language.code);
    },
  })),
);
</script>

<template>
  <div class="language-menu">
    <Menu
      :items="items"
      :label="t('common.language.label')"
      placement="bottom-end"
      :texts="props.texts"
    >
      <template #trigger="{ props: trigger }">
        <Button
          v-bind="trigger"
          class="language-menu-trigger"
          :label="props.modelValue.toUpperCase()"
          :aria-label="`${props.modelValue.toUpperCase()} · ${t('common.language.current', { name: active?.name ?? props.modelValue })}`"
          icon="translate"
          severity="secondary"
          fill="outlined"
          size="s"
          :cut="false"
        />
      </template>
    </Menu>
  </div>
</template>

<style scoped lang="scss" src="./LanguageMenu.scss"></style>
