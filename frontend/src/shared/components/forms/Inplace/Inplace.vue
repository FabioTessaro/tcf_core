<script setup lang="ts">
// Inplace (03.09): a value shown as text that turns into its field when
// edited, inside a form with the same label, height and validation. At
// rest it reads as text (32 tall, 44 on phones); on hover a surface-2 fill
// and a pencil show it can be edited (never when read-only). Click or Enter
// opens the real field (input, select, date picker: its rules apply); Enter
// or ✓ saves, Escape or ✕ cancels, a press outside saves when the value is
// valid. One at a time: opening another saves or cancels the open one
// first. Focus moves to the field, and back to the value after saving. On
// phones, long values and pickers can edit in a bottom sheet.
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";

import { injectField, useDismiss, usePhone, useTexts } from "@shared/composables";
import { tokenMs } from "@shared/utils";

import { BottomSheet } from "../../overlays/BottomSheet";
import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";

import { currentInplace, setCurrentInplace } from "./current";
import type { InplaceProps } from "./Inplace.types";

const props = withDefaults(defineProps<InplaceProps>(), {
  modelValue: undefined,
  text: undefined,
  label: undefined,
  save: undefined,
  readonly: false,
  disabled: false,
  sheet: false,
});

const emit = defineEmits<{
  "update:modelValue": [value: unknown];
  /** Saved (after save resolved, when given). */
  change: [value: unknown];
  cancel: [];
}>();

defineSlots<{
  /** The field, bound to the copy: v-model="draft.value". */
  default: (scope: { draft: { value: unknown }; save: () => void; cancel: () => void }) => unknown;
}>();

const { t } = useTexts(() => props.texts);
const field = injectField();
const phone = usePhone();

const root = ref<HTMLElement>();
const display = ref<HTMLButtonElement>();
const editor = ref<HTMLElement>();
const editing = ref(false);
const saving = ref(false);
const justSaved = ref(false);
const draft = ref<{ value: unknown }>({ value: props.modelValue });

const name = computed(() => props.label ?? field?.label.value ?? "");
const shown = computed(() => {
  if (props.text !== undefined) return props.text;
  const value = props.modelValue;
  if (value === null || value === undefined || value === "") return "";
  return Array.isArray(value) ? value.join(", ") : String(value);
});
const locked = computed(() => props.disabled || Boolean(field?.disabled.value));
const readonly = computed(() => props.readonly || Boolean(field?.readonly.value));
const inSheet = computed(() => props.sheet && phone.value);

// --- One at a time --------------------------------------------------------------------

const self = { finish: () => finish() };

async function open(): Promise<void> {
  if (locked.value || readonly.value || editing.value) return;
  const other = currentInplace();
  if (other && other !== self) await other.finish();
  setCurrentInplace(self);
  draft.value = { value: copy(props.modelValue) };
  editing.value = true;
  await nextTick();
  if (!inSheet.value) dismiss.activate();
  focusField();
}

/** The field edits a copy: lists are copied, so the value is not changed in place. */
function copy(value: unknown): unknown {
  return Array.isArray(value) ? [...value] : value;
}

function focusField(): void {
  const scope = inSheet.value ? document.querySelector(".inplace-sheet") : editor.value;
  scope
    ?.querySelector<HTMLElement>(
      "input:not([type='hidden']), textarea, [role='combobox'], [tabindex='0']",
    )
    ?.focus();
}

function close(focusValue: boolean): void {
  editing.value = false;
  dismiss.deactivate();
  if (currentInplace() === self) setCurrentInplace(undefined);
  if (focusValue) void nextTick(() => display.value?.focus());
}

/** Saves when valid, otherwise cancels (another one is opening). */
async function finish(): Promise<void> {
  if (!editing.value) return;
  if (field?.invalid.value) cancel(false);
  else await commit(false);
}

let savedTimer: ReturnType<typeof setTimeout> | undefined;

async function commit(focusValue = true): Promise<void> {
  if (saving.value) return;
  if (field?.invalid.value && !props.save) return;
  const value = draft.value.value;
  if (props.save) {
    saving.value = true;
    field?.setError(undefined);
    try {
      await props.save(value);
    } catch (error) {
      field?.setError(error instanceof Error ? error.message : String(error));
      saving.value = false;
      return;
    }
    saving.value = false;
  }
  emit("update:modelValue", value);
  emit("change", value);
  close(focusValue);
  justSaved.value = true;
  clearTimeout(savedTimer);
  savedTimer = setTimeout(() => (justSaved.value = false), 2 * tokenMs("--dur-base", 160));
}

function cancel(focusValue = true): void {
  field?.setError(undefined);
  emit("cancel");
  close(focusValue);
}

const dismiss = useDismiss(
  editor,
  (reason) => {
    if (reason === "escape") cancel();
    else if (!field?.invalid.value) void commit(false);
  },
  { trigger: root },
);

function onKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented || event.key !== "Enter") return;
  if (event.target instanceof HTMLTextAreaElement && !(event.ctrlKey || event.metaKey)) return;
  if ((event.target as HTMLElement).closest("button")) return;
  event.preventDefault();
  void commit();
}

watch(
  () => props.modelValue,
  (value) => {
    if (!editing.value) draft.value = { value };
  },
);

onBeforeUnmount(() => {
  clearTimeout(savedTimer);
  if (currentInplace() === self) setCurrentInplace(undefined);
});
</script>

<template>
  <div ref="root" class="inplace" :data-editing="editing || undefined">
    <template v-if="!editing || inSheet">
      <span v-if="readonly" class="inplace-display" data-readonly>{{
        shown || t("common.form.inplace.empty")
      }}</span>
      <button
        v-else
        ref="display"
        type="button"
        class="inplace-display"
        :data-empty="!shown || undefined"
        :data-saved="justSaved || undefined"
        :disabled="locked"
        :aria-label="
          t('common.form.inplace.edit', {
            label: name,
            value: shown || t('common.form.inplace.empty'),
          })
        "
        @click="open"
      >
        <span class="inplace-value">{{ shown || t("common.form.inplace.empty") }}</span>
        <Icon class="inplace-pencil" name="edit" size="s" />
      </button>
    </template>
    <div v-if="editing && !inSheet" ref="editor" class="inplace-editor" @keydown="onKeydown">
      <div class="inplace-field">
        <slot :draft="draft" :save="() => commit()" :cancel="() => cancel()" />
      </div>
      <span class="inplace-actions">
        <Button
          :label="t('common.form.inplace.save')"
          icon="check"
          icon-only
          severity="primary"
          fill="solid"
          :loading="saving"
          :loading-label="t('common.form.inplace.saving')"
          @click="commit()"
        />
        <Button
          :label="t('common.form.inplace.cancel')"
          icon="close"
          icon-only
          severity="secondary"
          fill="outlined"
          :disabled="saving"
          @click="cancel()"
        />
      </span>
    </div>
    <BottomSheet
      v-if="props.sheet"
      class="inplace-sheet"
      :open="editing && inSheet"
      :title="name"
      @update:open="(next: boolean) => !next && cancel()"
    >
      <div class="inplace-sheet-body" @keydown="onKeydown">
        <slot :draft="draft" :save="() => commit()" :cancel="() => cancel()" />
      </div>
      <template #footer>
        <Button
          :label="t('common.form.inplace.save')"
          full-width
          :loading="saving"
          :loading-label="t('common.form.inplace.saving')"
          @click="commit()"
        />
      </template>
    </BottomSheet>
  </div>
</template>

<style scoped lang="scss" src="./Inplace.scss"></style>
