<script setup lang="ts">
// Command menu (07.02): one search box for everything — jump to records,
// run actions, change settings. A combobox over a listbox
// (aria-activedescendant): the field keeps focus, ↑ ↓ move, Enter runs,
// Escape closes. While empty it lists the recents, then the actions.
// Typing ranks the actions (always first), then quick matches (`search`);
// Enter or a 600 ms pause replaces the quick matches with up to five deep
// results (`deepSearch`), with a spinner while it runs. Input 44 (phones
// 48), rows 32 (44) with an 18 icon, a caption and key chips; at most eight
// rows, then it scrolls; group labels 10 / 700 caps; optional key hints
// below. A row with a page opens it (the field shows its trail); Backspace
// on an empty field goes back. Result counts are announced.
//
// A dialog 560 wide, 12 % from the top over the scrim (Ctrl/⌘+K or /, or the
// trigger with its hint), or inline (420) in a page. Phones: the full screen
// with Cancel beside the field.
import {
  computed,
  getCurrentInstance,
  nextTick,
  onScopeDispose,
  ref,
  shallowRef,
  watch,
} from "vue";
import { useI18n } from "vue-i18n";
import type { Router } from "vue-router";

import {
  announce,
  provideLayer,
  registerHotkey,
  useBackClose,
  useFocusTrap,
  useLayerTarget,
  usePhone,
  useScrollLock,
} from "@shared/composables";
import { tokenMs } from "@shared/utils";

import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";
import { KeyboardKey } from "../../primitives/KeyboardKey";
import { Spinner } from "../../primitives/Spinner";

import { DEEP_MAX, grouped, matchItems, type CommandRow } from "./command-model";
import type { CommandItem, CommandMenuProps, CommandPage } from "./CommandMenu.types";

const props = withDefaults(defineProps<CommandMenuProps>(), {
  label: undefined,
  placeholder: undefined,
  open: false,
  recents: () => [],
  search: undefined,
  deepSearch: undefined,
  hotkey: true,
  trigger: false,
});

const emit = defineEmits<{
  "update:open": [open: boolean];
  select: [item: CommandItem];
}>();

const { t } = useI18n();
const instance = getCurrentInstance();
const uid = `command-${instance?.uid ?? 0}`;
const phone = usePhone();
const name = computed(() => props.label ?? t("common.command.label"));

// --- Pages, query and results ----------------------------------------------------

const pages = shallowRef<CommandPage[]>([]);
const page = computed(() => pages.value.at(-1));
const query = ref("");
const quick = shallowRef<readonly CommandItem[]>([]);
const deep = shallowRef<readonly CommandItem[] | null>(null);
const deepLoading = ref(false);
const failed = ref(false);
const actions = computed(() => page.value?.items ?? props.items);

const rows = computed<CommandRow[]>(() => {
  const q = query.value.trim();
  if (!q) {
    const recents = page.value ? [] : props.recents;
    return [
      ...recents.map((item): CommandRow => ({
        kind: "item",
        item,
        group: t("common.command.recent"),
      })),
      ...grouped(actions.value, t("common.command.actions")),
    ];
  }
  const list: CommandRow[] = grouped(matchItems(actions.value, q), t("common.command.actions"));
  if (page.value) return list;
  // Deep results replace the quick matches.
  if (deep.value) {
    const top = deep.value.slice(0, DEEP_MAX);
    list.push(
      ...top.map((item): CommandRow => ({ kind: "item", item, group: t("common.command.more") })),
    );
  } else {
    const group = t("common.command.matches");
    list.push(...quick.value.map((item): CommandRow => ({ kind: "item", item, group })));
    if (props.deepSearch) list.push({ kind: "deep", group: t("common.command.more") });
  }
  return list;
});

const sections = computed(() => {
  const out: { group: string; rows: { row: CommandRow; index: number }[] }[] = [];
  rows.value.forEach((row, index) => {
    const last = out.at(-1);
    if (last && last.group === row.group) last.rows.push({ row, index });
    else out.push({ group: row.group, rows: [{ row, index }] });
  });
  return out;
});

const active = ref(-1);
const optionId = (index: number) => `${uid}-option-${index}`;
const rowDisabled = (row: CommandRow | undefined) =>
  row?.kind === "item" && Boolean(row.item.disabled);

function firstEnabled(): number {
  return rows.value.findIndex((row) => !rowDisabled(row));
}

watch(rows, () => {
  active.value = firstEnabled();
});

let quickAbort: AbortController | undefined;
let deepAbort: AbortController | undefined;
let deepTimer: ReturnType<typeof setTimeout> | undefined;
let announceTimer: ReturnType<typeof setTimeout> | undefined;

function cancelSearches(): void {
  quickAbort?.abort();
  deepAbort?.abort();
  clearTimeout(deepTimer);
  deepLoading.value = false;
}

async function runQuick(q: string): Promise<void> {
  if (!props.search || page.value) return;
  quickAbort = new AbortController();
  const signal = quickAbort.signal;
  try {
    const found = await props.search(q, signal);
    if (!signal.aborted) quick.value = found;
  } catch {
    if (!signal.aborted) failed.value = true;
  }
}

async function runDeep(): Promise<void> {
  const q = query.value.trim();
  if (!props.deepSearch || !q || page.value || deep.value) return;
  clearTimeout(deepTimer);
  deepAbort?.abort();
  deepAbort = new AbortController();
  const signal = deepAbort.signal;
  deepLoading.value = true;
  try {
    const found = await props.deepSearch(q, signal);
    if (!signal.aborted) deep.value = found;
  } catch {
    if (!signal.aborted) failed.value = true;
  } finally {
    if (!signal.aborted) deepLoading.value = false;
  }
}

watch(query, (value) => {
  cancelSearches();
  quick.value = [];
  deep.value = null;
  failed.value = false;
  const q = value.trim();
  if (!q) return;
  void runQuick(q);
  if (props.deepSearch && !page.value)
    deepTimer = setTimeout(() => void runDeep(), tokenMs("--delay-deep-search", 600));
});

// Counts are announced once typing settles.
watch([rows, deepLoading], () => {
  clearTimeout(announceTimer);
  if (!query.value.trim() || deepLoading.value) return;
  announceTimer = setTimeout(
    () => {
      const count = rows.value.filter((row) => row.kind === "item").length;
      announce(
        count
          ? t("common.command.results", { count }, count)
          : t("common.command.empty", { query: query.value.trim() }),
      );
    },
    tokenMs("--delay-deep-search", 600) / 2,
  );
});

onScopeDispose(() => {
  cancelSearches();
  clearTimeout(announceTimer);
});

// --- Running --------------------------------------------------------------------

function go(item: CommandItem): void {
  if (item.page) {
    pages.value = [...pages.value, item.page];
    query.value = "";
    void nextTick(() => input.value?.focus());
    return;
  }
  item.run?.();
  if (item.to) {
    const router = instance?.appContext.config.globalProperties.$router as Router | undefined;
    void router?.push(item.to);
  } else if (item.href) window.location.assign(item.href);
  emit("select", item);
  close();
}

function activate(index: number): void {
  const row = rows.value.at(index);
  if (!row || rowDisabled(row)) return;
  if (row.kind === "deep") void runDeep();
  else go(row.item);
}

function move(delta: number): void {
  const count = rows.value.length;
  if (!count) return;
  let index = active.value;
  for (let step = 0; step < count; step += 1) {
    index = (index + delta + count) % count;
    if (!rowDisabled(rows.value.at(index))) break;
  }
  active.value = index;
  void nextTick(() =>
    document.getElementById(optionId(index))?.scrollIntoView?.({ block: "nearest" }),
  );
}

function onKeydown(event: KeyboardEvent): void {
  switch (event.key) {
    case "ArrowDown":
      move(1);
      break;
    case "ArrowUp":
      move(-1);
      break;
    case "PageDown":
      move(Math.min(8, rows.value.length - 1 - active.value) || 1);
      break;
    case "PageUp":
      move(-Math.min(8, active.value) || -1);
      break;
    case "Enter":
      if (active.value >= 0) activate(active.value);
      else void runDeep();
      break;
    case "Backspace":
      if (query.value || !pages.value.length) return;
      pages.value = pages.value.slice(0, -1);
      break;
    case "Escape":
      if (props.inline && query.value) query.value = "";
      else if (!props.inline) close();
      else return;
      break;
    default:
      return;
  }
  event.preventDefault();
}

function reset(): void {
  pages.value = [];
  query.value = "";
  active.value = firstEnabled();
}

// --- The dialog ---------------------------------------------------------------------

const layer = ref<HTMLElement>();
const panel = ref<HTMLElement>();
const input = ref<HTMLInputElement>();
const teleportTo = useLayerTarget();
provideLayer(layer);

function close(): void {
  if (props.inline) {
    reset();
    return;
  }
  emit("update:open", false);
}

function show(): void {
  emit("update:open", true);
}

const trap = useFocusTrap(panel, { onEscape: close, initialFocus: () => input.value });
const scroll = useScrollLock();
useBackClose(
  computed(() => props.open && !props.inline),
  close,
);

watch(
  () => props.open && !props.inline,
  async (open) => {
    if (open) {
      reset();
      await nextTick();
      scroll.lock();
      trap.activate();
    } else {
      trap.deactivate();
      scroll.unlock();
      cancelSearches();
    }
  },
  { immediate: true },
);

// Ctrl/⌘+K, or / anywhere outside a field.
let unregister: (() => void)[] = [];
watch(
  () => props.hotkey && !props.inline,
  (on) => {
    unregister.forEach((off) => off());
    const run = (event: KeyboardEvent) => {
      event.preventDefault();
      if (!props.open) show();
    };
    const group = t("common.sideBar.group");
    unregister = on
      ? [
          registerHotkey({
            id: `command:${uid}`,
            keys: ["mod", "k"],
            label: name.value,
            group,
            run,
          }),
          registerHotkey({
            id: `command:${uid}:slash`,
            keys: ["/"],
            label: name.value,
            group,
            run,
          }),
        ]
      : [];
  },
  { immediate: true },
);
onScopeDispose(() => unregister.forEach((off) => off()));

const trail = computed(() => pages.value.map((entry) => entry.label).join(" › "));
const placeholder = computed(
  () => page.value?.placeholder ?? props.placeholder ?? t("common.command.placeholder"),
);

defineExpose({ show, close });
</script>

<template>
  <button
    v-if="props.trigger && !props.inline"
    type="button"
    class="command-trigger"
    aria-haspopup="dialog"
    :aria-expanded="props.open"
    aria-keyshortcuts="Control+K Meta+K"
    @click="show"
  >
    <Icon name="search" size="m" />
    <span class="command-trigger-label">{{ t("common.command.trigger") }}</span>
    <KeyboardKey v-if="props.hotkey" class="command-trigger-keys" :keys="['mod', 'k']" size="s" />
  </button>

  <Teleport :to="teleportTo" :disabled="props.inline">
    <Transition :name="props.inline ? undefined : 'command'">
      <div
        v-if="props.inline || props.open"
        ref="layer"
        :class="props.inline ? 'command-inline' : 'command-layer'"
        :data-layer="props.inline ? undefined : ''"
      >
        <div v-if="!props.inline" class="command-scrim" aria-hidden="true" @click="close" />
        <section
          ref="panel"
          class="command"
          :role="props.inline ? undefined : 'dialog'"
          :aria-modal="props.inline ? undefined : 'true'"
          :aria-label="props.inline ? undefined : name"
          :data-phone="phone || undefined"
          :data-inline="props.inline || undefined"
        >
          <div class="command-field">
            <Icon class="command-field-icon" name="search" size="m" />
            <div class="command-field-text">
              <p v-if="trail" class="command-trail">{{ trail }}</p>
              <input
                :id="`${uid}-input`"
                ref="input"
                v-model="query"
                class="command-input"
                type="text"
                role="combobox"
                autocomplete="off"
                spellcheck="false"
                aria-autocomplete="list"
                aria-expanded="true"
                :aria-label="page ? page.label : name"
                :aria-controls="`${uid}-list`"
                :aria-activedescendant="active >= 0 ? optionId(active) : undefined"
                :placeholder="placeholder"
                enterkeyhint="go"
                @keydown="onKeydown"
              />
            </div>
            <Spinner v-if="deepLoading" size="s" :label="t('common.command.searching')" />
            <Button
              v-if="phone && !props.inline"
              :label="t('common.cancel')"
              fill="text"
              :cut="false"
              @click="close"
            />
          </div>

          <div
            v-show="rows.length"
            :id="`${uid}-list`"
            :key="pages.length"
            class="command-list"
            :data-paged="pages.length || undefined"
            role="listbox"
            :aria-label="name"
          >
            <div
              v-for="section in sections"
              :key="section.group"
              class="command-group"
              role="group"
              :aria-labelledby="`${uid}-${section.rows.at(0)?.index}-heading`"
            >
              <p
                :id="`${uid}-${section.rows.at(0)?.index}-heading`"
                class="command-heading"
                role="presentation"
              >
                {{ section.group }}
              </p>
              <div
                v-for="{ row, index } in section.rows"
                :id="optionId(index)"
                :key="index"
                class="command-row"
                role="option"
                :aria-selected="index === active"
                :aria-disabled="rowDisabled(row) || undefined"
                :data-deep="row.kind === 'deep' || undefined"
                @pointermove="!rowDisabled(row) && (active = index)"
                @mousedown.prevent
                @click="activate(index)"
              >
                <template v-if="row.kind === 'item'">
                  <Icon
                    v-if="row.item.icon"
                    class="command-row-icon"
                    :name="row.item.icon"
                    size="m"
                  />
                  <span class="command-row-text">
                    <span class="command-row-label">{{ row.item.label }}</span>
                    <span v-if="row.item.description" class="command-row-description">
                      {{ row.item.description }}
                    </span>
                  </span>
                  <KeyboardKey
                    v-if="row.item.shortcut"
                    class="command-row-keys"
                    :keys="[...row.item.shortcut]"
                    size="s"
                  />
                  <Icon
                    v-if="row.item.page"
                    class="command-row-icon"
                    name="chevron_right"
                    size="m"
                  />
                </template>
                <template v-else>
                  <Icon class="command-row-icon" name="search" size="m" />
                  <span class="command-row-text">
                    <span class="command-row-label">
                      {{ t("common.command.deeper", { query: query.trim() }) }}
                    </span>
                  </span>
                  <KeyboardKey class="command-row-keys" keys="enter" size="s" />
                </template>
              </div>
            </div>
          </div>
          <p v-if="query.trim() && !rows.length && !deepLoading" class="command-empty">
            {{
              failed
                ? t("common.command.failed")
                : t("common.command.empty", { query: query.trim() })
            }}
          </p>
          <footer v-if="!phone" class="command-hints" aria-hidden="true">
            <span>
              <KeyboardKey :keys="['up']" size="s" /><KeyboardKey :keys="['down']" size="s" />
              {{ t("common.command.move") }}
            </span>
            <span><KeyboardKey keys="enter" size="s" />{{ t("common.command.open") }}</span>
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss" src="./CommandMenu.scss"></style>
