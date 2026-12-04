<script setup lang="ts">
// Keyboard key (03.10): a key or combination as physical keys, the same in
// menus, tooltips, help and text. One <kbd> per key; a combination wraps
// them in another <kbd>. Follows the user's platform, never both; read as
// full names ("Control E"). Hidden on touch-only devices.
import { computed } from "vue";
import { useI18n } from "vue-i18n";

import { usePlatform } from "@shared/composables";

import { keyLabel } from "./key-labels";
import type { KeyboardKeyProps } from "./KeyboardKey.types";

const props = withDefaults(defineProps<KeyboardKeyProps>(), { size: "m" });

const { t } = useI18n();
const { platform } = usePlatform();

const keys = computed(() =>
  (typeof props.keys === "string" ? [props.keys] : props.keys).map((key) =>
    keyLabel(key, platform, t),
  ),
);
</script>

<template>
  <kbd v-if="keys.length > 1" class="key-combo" :data-size="props.size">
    <template v-for="(key, i) in keys" :key="i">
      <span v-if="i > 0" class="key-combo-joiner" aria-hidden="true">+</span>
      <kbd class="key"
        ><span aria-hidden="true">{{ key.short }}</span
        ><span class="key-name">{{ key.name }}</span></kbd
      >
    </template>
  </kbd>
  <kbd v-else class="key" :data-size="props.size"
    ><span aria-hidden="true">{{ keys[0]?.short }}</span
    ><span class="key-name">{{ keys[0]?.name }}</span></kbd
  >
</template>

<style scoped lang="scss" src="./KeyboardKey.scss"></style>
