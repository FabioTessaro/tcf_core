<script setup lang="ts" generic="N extends TreeNode">
// Tree select (05.21): one or several nodes from a tree. Unlike the cascade
// select any level can be chosen and the whole branch stays in view. The
// panel drops under the field (its width, at most 400): rows 30, indent 20,
// chevrons turning 90° in 200. Multiple uses checkboxes: checking a parent
// checks its children, partial parents are mixed, and the field names the
// highest fully selected nodes ("Inlet", not each child). Search shows the
// matches with their ancestors, open. Large trees load children on opening,
// a 16 spinner in place of the chevron. Keys: Enter selects, Space ticks,
// → ← open and close. On phones a tall sheet with search on top and, in
// multiple mode, Apply (the cascade select's deviation: not full screen).
// A combobox whose popup is a tree; the field announces "3 selected".
import { computed, nextTick, ref, type ComponentPublicInstance } from "vue";

import { useFieldControl, usePhone, useTexts } from "@shared/composables";

import { Tree, findNode, topChecked, type TreeKey, type TreeNode } from "../../data/Tree";
import { Icon } from "../../primitives/Icon";
import { FieldBox } from "../FieldBox";
import { FieldPanel } from "../FieldPanel";

import type { TreeSelectProps } from "./TreeSelect.types";

const props = withDefaults(defineProps<TreeSelectProps<N>>(), {
  modelValue: null,
  multiple: false,
  selectable: "all",
  placeholder: undefined,
  filter: true,
  load: undefined,
  clearable: false,
  icon: undefined,
  name: undefined,
  id: undefined,
  ariaLabel: undefined,
  invalid: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  size: undefined,
  variant: undefined,
  fluid: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: TreeKey | TreeKey[] | null];
  change: [value: TreeKey | TreeKey[] | null];
}>();

const { t } = useTexts(() => props.texts);
const control = useFieldControl(props, "tree-select");
const phone = usePhone();

const box = ref<ComponentPublicInstance>();
const trigger = ref<HTMLElement>();
const search = ref<HTMLInputElement>();
const tree = ref<{
  onKeydown: (event: KeyboardEvent) => boolean;
  onFocus: () => void;
  focusKey: (key: TreeKey) => void;
  activeId: string | undefined;
}>();
const anchor = computed(() => (box.value?.$el as HTMLElement | undefined) ?? null);
const treeId = computed(() => `${control.id.value}-tree`);

const open = ref(false);
const query = ref("");
/** Open nodes: on opening, the paths to the chosen nodes. */
const expanded = ref<TreeKey[]>([]);
/** Phones, multiple: the ticks wait for Apply. */
const pending = ref<TreeKey[] | null>(null);

const keys = computed<TreeKey[]>(() => {
  const value = props.modelValue;
  if (value === null || value === undefined) return [];
  return Array.isArray(value) ? [...(value as readonly TreeKey[])] : [value as TreeKey];
});
const deferred = computed(() => phone.value && props.multiple);
const treeSelection = computed(() =>
  props.multiple ? (pending.value ?? keys.value) : (props.modelValue as TreeKey | null),
);

// Labels of chosen nodes, kept for nodes loaded lazily (not in props.nodes).
const known = new Map<TreeKey, N>();
const nodeOf = (key: TreeKey): N | undefined =>
  findNode(props.nodes, key, (node) => node.children as readonly N[] | undefined)?.node ??
  known.get(key);

const leavesOnly = computed(() => props.selectable === "leaves");
/** A parent: children loaded, or still to load (leaf false). */
const isParent = (node: N | undefined): boolean =>
  Boolean(node && (node.children?.length || node.leaf === false));

const shown = computed<N[]>(() => {
  if (!props.multiple) {
    const node = keys.value[0] === undefined ? undefined : nodeOf(keys.value[0]);
    return node ? [node] : [];
  }
  // Leaves only: the chosen leaves themselves, in tree order.
  if (leavesOnly.value) {
    return keys.value.map(nodeOf).filter((node): node is N => Boolean(node));
  }
  const top = topChecked(
    props.nodes,
    new Set(keys.value),
    (node) => node.children as readonly N[] | undefined,
  );
  // Checked nodes loaded lazily are not in the static tree: list them as they are.
  const inTree = new Set<TreeKey>();
  for (const node of top) inTree.add(node.key);
  const extra = keys.value
    .filter(
      (key) => !findNode(props.nodes, key, (node) => node.children as readonly N[] | undefined),
    )
    .map((key) => known.get(key))
    .filter((node): node is N => Boolean(node));
  return [...top, ...extra.filter((node) => !inTree.has(node.key))];
});
const display = computed(() => shown.value.map((node) => node.label).join(", "));

function commit(value: TreeKey | TreeKey[] | null): void {
  emit("update:modelValue", value);
  emit("change", value);
}

function setOpen(next: boolean): void {
  if (next === open.value || control.disabled.value || control.readonly.value) return;
  open.value = next;
  pending.value = null;
  query.value = "";
  if (next) {
    const paths = new Set<TreeKey>();
    for (const key of keys.value) {
      const found = findNode(props.nodes, key, (node) => node.children as readonly N[] | undefined);
      for (const ancestor of found?.ancestors ?? []) paths.add(ancestor.key);
    }
    expanded.value = [...paths];
    void nextTick(() => {
      if (props.filter) search.value?.focus();
      if (keys.value[0] !== undefined) tree.value?.focusKey(keys.value[0]);
      else tree.value?.onFocus();
    });
  }
}

function onSelection(value: TreeKey | TreeKey[] | null): void {
  if (props.multiple) {
    let next = (value as TreeKey[] | null) ?? [];
    // Leaves only: the cascade checked the parents too; keep the leaves.
    // Parents whose children are not loaded yet stay, standing for them.
    if (leavesOnly.value) next = next.filter((key) => !nodeOf(key)?.children?.length);
    if (deferred.value) pending.value = next;
    else commit(next);
    return;
  }
  // Leaves only: a parent opens or closes instead of being chosen.
  if (leavesOnly.value && value !== null && isParent(nodeOf(value as TreeKey))) {
    const key = value as TreeKey;
    expanded.value = expanded.value.includes(key)
      ? expanded.value.filter((open) => open !== key)
      : [...expanded.value, key];
    return;
  }
  commit(value);
  setOpen(false);
  trigger.value?.focus();
}

function apply(): void {
  if (pending.value) commit(pending.value);
  setOpen(false);
  trigger.value?.focus();
}

function onKeydown(event: KeyboardEvent): void {
  if (control.disabled.value || control.readonly.value) return;
  if (!open.value) {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      setOpen(true);
    }
    return;
  }
  if (event.key === "Tab") {
    setOpen(false);
    return;
  }
  // In the search field, letters type; the rest drives the tree.
  const typing = event.target === search.value;
  if (typing && (event.key.length === 1 && event.key !== "*" ? true : event.key === " ")) return;
  if (typing && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key) && query.value)
    return;
  tree.value?.onKeydown(event);
}

function onDismiss(reason: "escape" | "outside"): void {
  setOpen(false);
  if (reason === "escape") trigger.value?.focus();
}

function clear(): void {
  commit(props.multiple ? [] : null);
}

function remember(nodes: readonly N[]): readonly N[] {
  for (const node of nodes) known.set(node.key, node);
  return nodes;
}
const load = computed(() =>
  props.load
    ? async (node: N) => remember(await (props.load as (n: N) => Promise<readonly N[]>)(node))
    : undefined,
);

const activeId = computed(() => (open.value ? tree.value?.activeId : undefined));
const countLabel = computed(() =>
  props.multiple
    ? t("common.selection.count", { count: keys.value.length }, keys.value.length)
    : "",
);
</script>

<template>
  <div class="tree-select" :data-fluid="control.fluid.value || undefined">
    <FieldBox
      :id="control.id.value"
      ref="box"
      class="tree-select-box"
      :size="control.size.value"
      :variant="control.variant.value"
      :invalid="control.invalid.value"
      :disabled="control.disabled.value"
      :readonly="control.readonly.value"
      :filled="shown.length > 0"
      :label="control.label.value"
      :label-id="control.field?.labelId"
      :label-position="control.labelPosition.value"
      :float-placement="control.floatPlacement.value"
      :required="control.required.value"
      :icon="props.icon"
      :clearable="props.clearable && !control.required.value && keys.length > 0"
      :clear-label="t('common.form.clear', { label: control.label.value })"
      :fluid="control.fluid.value"
      :data-open="open || undefined"
      @clear="clear"
      @click="setOpen(!open)"
    >
      <div
        :id="control.id.value"
        ref="trigger"
        class="field-box-input tree-select-value"
        role="combobox"
        aria-haspopup="tree"
        :tabindex="control.disabled.value ? -1 : 0"
        :aria-expanded="open"
        :aria-controls="open ? treeId : undefined"
        :aria-activedescendant="props.filter ? undefined : activeId"
        :aria-labelledby="control.ariaLabel.value ? undefined : control.labelledBy.value"
        :aria-label="control.ariaLabel.value"
        :aria-describedby="control.describedBy.value"
        :aria-required="control.required.value || undefined"
        :aria-invalid="control.invalid.value || undefined"
        :aria-disabled="control.disabled.value || undefined"
        :aria-readonly="control.readonly.value || undefined"
        :data-placeholder="!shown.length || undefined"
        @keydown="onKeydown"
      >
        <span class="tree-select-text">{{
          display || (control.labelPosition.value !== "float" ? props.placeholder : "")
        }}</span>
        <span v-if="props.multiple && keys.length" class="tree-select-count">{{ countLabel }}</span>
      </div>
      <template #trailing>
        <Icon
          v-if="!control.readonly.value"
          class="tree-select-chevron"
          name="expand_more"
          size="l"
        />
      </template>
    </FieldBox>
    <template v-if="props.name">
      <input v-for="key in keys" :key="String(key)" type="hidden" :name="props.name" :value="key" />
    </template>
    <FieldPanel
      :id="`${treeId}-panel`"
      :open="open"
      :anchor="anchor"
      :title="control.label.value || props.ariaLabel"
      @update:open="(next: boolean) => setOpen(next)"
      @dismiss="onDismiss"
    >
      <div class="tree-select-panel">
        <div v-if="props.filter" class="tree-select-search">
          <Icon name="search" size="m" />
          <input
            ref="search"
            v-model="query"
            class="tree-select-search-input"
            type="text"
            role="combobox"
            autocomplete="off"
            aria-autocomplete="list"
            aria-expanded="true"
            aria-haspopup="tree"
            :aria-label="t('common.form.select.filter')"
            :placeholder="t('common.form.select.filter')"
            :aria-controls="treeId"
            :aria-activedescendant="activeId"
            @keydown="onKeydown"
          />
        </div>
        <Tree
          :id="treeId"
          ref="tree"
          v-model:expanded="expanded"
          :nodes="props.nodes"
          :selection-mode="props.multiple ? 'checkbox' : 'single'"
          :selection="treeSelection"
          :load="load"
          :query="query"
          :aria-label="control.label.value || props.ariaLabel"
          controlled
          :open-on-tap="leavesOnly"
          max-height="20rem"
          @update:selection="onSelection"
        />
      </div>
      <template v-if="deferred" #footer>
        <button type="button" class="tree-select-apply" @click="apply">
          {{ t("common.form.treeSelect.apply") }}
        </button>
      </template>
    </FieldPanel>
  </div>
</template>

<style scoped lang="scss" src="./TreeSelect.scss"></style>
