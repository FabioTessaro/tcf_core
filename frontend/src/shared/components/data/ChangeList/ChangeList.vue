<script setup lang="ts">
// Change list: the fields of a record that one change touched, each with its
// value before and after (an audit event, a record's history). A description
// list: the field is the term, the two values its descriptions, each named
// for screen readers. Columns on wider screens, stacked on phones. Empty
// values and hidden secrets are words, never blanks.
import { computed } from "vue";

import { useTexts } from "@shared/composables";

import type { ChangeListProps, FieldChange } from "./ChangeList.types";

const props = withDefaults(defineProps<ChangeListProps>(), {
  ariaLabel: undefined,
  hiddenValue: undefined,
  format: undefined,
  texts: undefined,
});

const { t } = useTexts(() => props.texts);

type Shown = { text: string; kind: "value" | "empty" | "hidden" | "code" };

function isEmpty(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    value === "" ||
    (Array.isArray(value) && value.length === 0)
  );
}

function show(value: unknown, change: FieldChange): Shown {
  if (props.hiddenValue !== undefined && value === props.hiddenValue)
    return { text: t("common.changeList.hidden"), kind: "hidden" };
  if (isEmpty(value)) return { text: t("common.changeList.empty"), kind: "empty" };
  if (props.format) return { text: props.format(value, change), kind: "value" };
  if (typeof value === "string") return { text: value, kind: "value" };
  if (typeof value === "number" || typeof value === "boolean")
    return { text: String(value), kind: "value" };
  return { text: JSON.stringify(value), kind: "code" };
}

const rows = computed(() =>
  props.changes.map((change) => ({
    key: change.field,
    label: change.label ?? change.field,
    before: show(change.before, change),
    after: show(change.after, change),
  })),
);
</script>

<template>
  <div class="change-list">
    <p v-if="rows.length === 0" class="change-list-none">{{ t("common.changeList.none") }}</p>
    <template v-else>
      <div class="change-list-head" aria-hidden="true">
        <span>{{ t("common.changeList.field") }}</span>
        <span>{{ t("common.changeList.before") }}</span>
        <span>{{ t("common.changeList.after") }}</span>
      </div>
      <dl class="change-list-rows" :aria-label="ariaLabel ?? t('common.changeList.label')">
        <div v-for="row in rows" :key="row.key" class="change-list-row">
          <dt class="change-list-field">{{ row.label }}</dt>
          <dd class="change-list-value" data-side="before" :data-kind="row.before.kind">
            <span class="change-list-side">{{ t("common.changeList.before") }}</span>
            <span class="change-list-text">{{ row.before.text }}</span>
          </dd>
          <dd class="change-list-value" data-side="after" :data-kind="row.after.kind">
            <span class="change-list-side">{{ t("common.changeList.after") }}</span>
            <span class="change-list-text">{{ row.after.text }}</span>
          </dd>
        </div>
      </dl>
    </template>
  </div>
</template>

<style scoped lang="scss" src="./ChangeList.scss"></style>
