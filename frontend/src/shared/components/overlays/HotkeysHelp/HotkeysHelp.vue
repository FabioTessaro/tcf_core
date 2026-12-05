<script setup lang="ts">
// Hotkeys help (03.08): a dialog listing every keyboard shortcut that works
// right now, grouped and searchable; the current page's group first, then
// the global ones. Opened with ? (Shift + /) from anywhere outside a field,
// or from the help menu; Escape closes. Keys follow the platform (Ctrl, or ⌘
// on macOS). Dialog M (560), two groups per row; rows 28, the action on the
// left and its keys on the right, read as "Save, Control S". The filter
// matches actions and keys. Mounted once, next to the dialog host.
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import {
  hotkeySequence,
  useFieldId,
  useHotkeyList,
  useHotkeys,
  usePlatform,
  type Hotkey,
} from "@shared/composables";
import { KeyboardKey, keyLabel } from "@shared/components/primitives";

import { InputText } from "../../forms/InputText";
import { Dialog } from "../Dialog";

import type { HotkeysHelpProps } from "./HotkeysHelp.types";

const props = withDefaults(defineProps<HotkeysHelpProps>(), { open: undefined });

const emit = defineEmits<{ "update:open": [open: boolean] }>();

const { t } = useI18n();
const { platform } = usePlatform();
const list = useHotkeyList();
const uid = useFieldId("hotkeys");

// Works with or without v-model.
const own = ref(false);
const shown = computed(() => props.open ?? own.value);

function setOpen(next: boolean): void {
  own.value = next;
  emit("update:open", next);
}

useHotkeys([
  {
    id: "hotkeys-help",
    keys: ["?"],
    label: t("common.hotkeys.open"),
    group: t("common.hotkeys.groups.global"),
    run: () => setOpen(!shown.value),
  },
]);

const query = ref("");
watch(shown, (open) => {
  if (open) query.value = "";
});

/** How a hotkey is read: "Control S", "G then P". */
function spoken(hotkey: Hotkey): string {
  return hotkeySequence(hotkey.keys)
    .map((combo) => combo.map((key) => keyLabel(key, platform, t).name).join(" "))
    .join(` ${t("common.hotkeys.then")} `);
}

/** What the filter matches: the keys as shown and as read. */
function keyText(hotkey: Hotkey): string {
  return hotkeySequence(hotkey.keys)
    .map((combo) => combo.map((key) => `${keyLabel(key, platform, t).short} ${key}`).join(" "))
    .join(" ");
}

const groups = computed(() => {
  const text = query.value.trim().toLowerCase();
  return list.value
    .map((group) => ({
      ...group,
      hotkeys: group.hotkeys.filter(
        (hotkey) =>
          !text ||
          hotkey.label.toLowerCase().includes(text) ||
          spoken(hotkey).toLowerCase().includes(text) ||
          keyText(hotkey).toLowerCase().includes(text),
      ),
    }))
    .filter((group) => group.hotkeys.length);
});
</script>

<template>
  <Dialog :open="shown" :title="t('common.hotkeys.title')" size="m" @update:open="setOpen">
    <InputText
      v-model="query"
      class="hotkeys-help-filter"
      type="search"
      icon="search"
      :aria-label="t('common.hotkeys.filter')"
      :placeholder="t('common.hotkeys.filter')"
      fluid
      data-autofocus
    />
    <div v-if="groups.length" class="hotkeys-help-groups">
      <section v-for="(group, groupIndex) in groups" :key="group.name" class="hotkeys-help-group">
        <h3 :id="`${uid}-${groupIndex}`" class="hotkeys-help-heading">{{ group.name }}</h3>
        <ul class="hotkeys-help-list" :aria-labelledby="`${uid}-${groupIndex}`">
          <li
            v-for="hotkey in group.hotkeys"
            :key="hotkey.id"
            class="hotkeys-help-row"
            :aria-label="t('common.hotkeys.row', { label: hotkey.label, keys: spoken(hotkey) })"
          >
            <span class="hotkeys-help-label" aria-hidden="true">{{ hotkey.label }}</span>
            <span class="hotkeys-help-keys" aria-hidden="true">
              <template v-for="(combo, index) in hotkeySequence(hotkey.keys)" :key="index">
                <span v-if="index > 0" class="hotkeys-help-then">{{
                  t("common.hotkeys.then")
                }}</span>
                <KeyboardKey :keys="combo" size="s" />
              </template>
            </span>
          </li>
        </ul>
      </section>
    </div>
    <p v-else class="hotkeys-help-empty" role="status">
      {{ t("common.hotkeys.noMatches", { query: query.trim() }) }}
    </p>
  </Dialog>
</template>

<style scoped lang="scss" src="./HotkeysHelp.scss"></style>
