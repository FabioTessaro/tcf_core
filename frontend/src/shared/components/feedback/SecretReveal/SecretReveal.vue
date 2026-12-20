<script setup lang="ts">
// Secret reveal: a secret the server shows once (an integration client's new
// API secret, later other credentials). A warning that it will not be shown
// again, the value in mono, selectable, and a copy button that says it copied.
// The secret is never put in the page's title, a toast or the URL.
import { ref } from "vue";

import { announce, useTexts } from "@shared/composables";

import { Message } from "../Message";
import { Button } from "../../primitives/Button";

import type { SecretRevealProps } from "./SecretReveal.types";

const props = withDefaults(defineProps<SecretRevealProps>(), {
  identifier: undefined,
  texts: undefined,
});
const emit = defineEmits<{ copied: [] }>();

const { t } = useTexts(() => props.texts);
const copied = ref(false);
const failed = ref(false);

async function copy(): Promise<void> {
  failed.value = false;
  try {
    await navigator.clipboard.writeText(props.value);
    copied.value = true;
    announce(t("common.secretReveal.copied"));
    emit("copied");
  } catch {
    // No clipboard (an insecure page, a refused permission): the value stays selectable.
    failed.value = true;
  }
}
</script>

<template>
  <div class="secret-reveal">
    <Message severity="warning" :text="t('common.secretReveal.warning')" />
    <dl class="secret-reveal-values">
      <div v-if="identifier" class="secret-reveal-row">
        <dt>{{ identifier.label }}</dt>
        <dd class="secret-reveal-value" data-kind="identifier">{{ identifier.value }}</dd>
      </div>
      <div class="secret-reveal-row">
        <dt>{{ label }}</dt>
        <dd class="secret-reveal-value" data-kind="secret">{{ value }}</dd>
      </div>
    </dl>
    <div class="secret-reveal-actions">
      <Button
        :label="copied ? t('common.secretReveal.copied') : t('common.secretReveal.copy', { label })"
        :icon="copied ? 'check' : 'content_copy'"
        severity="secondary"
        fill="outlined"
        @click="copy"
      />
      <span v-if="failed" class="secret-reveal-failed" role="status">
        {{ t("common.secretReveal.copy_failed") }}
      </span>
    </div>
  </div>
</template>

<style scoped lang="scss" src="./SecretReveal.scss"></style>
