<script setup lang="ts" generic="N extends TreeNode">
// Tree (10.08): nested items that open and close (folders, assemblies,
// categories). Rows 30, indent 18 per level, a chevron 18 to open, an icon
// 18 (muted, accent when selected), optional guide lines. Selection is
// single (default; accent-subtle with a 2 px edge), checkboxes whose
// parents show partial, or none. Click the chevron to open, the label to
// select; double-click opens and selects. Optional: lazy children (a
// spinner after 200 ms, a skeleton row; failures retry in place), a filter
// whose matches keep their parents open, drag and drop (onto a parent
// moves into it, a 2 px accent outline; between rows an accent line).
// Phones: rows 44, indent 16, no guides, no drag; taps open folders and
// select items. Opening is 200, closing 160 (height and chevron).
//
// The rows are one flat list of treeitems with aria-level, aria-setsize
// and aria-posinset; the tree keeps focus and points at the active row
// (aria-activedescendant), so long trees use the virtual scroller and the
// tree select drives it from its field. Keys: ↑ ↓, → opens or goes to the
// first child, ← closes or goes to the parent, Home End, * opens the
// siblings, Enter and Space select, typing jumps.
import { computed, nextTick, reactive, ref, shallowReactive, watch } from "vue";

import {
  announce,
  type DropTarget,
  useDragSort,
  useFieldId,
  useListbox,
  usePhone,
  useTexts,
} from "@shared/composables";

import { Icon } from "../../primitives/Icon";
import { VirtualScroller } from "../VirtualScroller";

import TreeLine from "./TreeLine.vue";

import {
  canMove,
  checkStates,
  filterTree,
  findNode,
  isExpandable,
  toggleCascade,
  visibleRows,
  type TreeMove,
  type TreeRow,
} from "./tree-model";
import type { TreeKey, TreeNode, TreeProps } from "./Tree.types";

const props = withDefaults(defineProps<TreeProps<N>>(), {
  selectionMode: "single",
  selection: null,
  expanded: undefined,
  load: undefined,
  filter: false,
  query: undefined,
  guides: false,
  draggable: false,
  ariaLabel: undefined,
  maxHeight: undefined,
  controlled: false,
  openOnTap: true,
  id: undefined,
});

const emit = defineEmits<{
  "update:selection": [value: TreeKey | TreeKey[] | null];
  "update:expanded": [value: TreeKey[]];
  /** A node was chosen with Enter or a double-click (open a record). */
  activate: [node: N];
  /** Drag and drop: the app moves the node (applyMove for a plain array). */
  move: [move: TreeMove<N>];
}>();

defineSlots<{
  /** Extra content after the label (a count, a status). */
  node?(props: { node: N; level: number }): unknown;
}>();

const { t } = useTexts(() => props.texts);
const phone = usePhone();
const treeId = props.id ?? useFieldId("tree");

// --- Children: own or loaded ------------------------------------------------------------

const loaded = shallowReactive(new Map<TreeKey, readonly N[]>());
const loading = reactive(new Set<TreeKey>());
const failed = reactive(new Set<TreeKey>());
const children = (node: N): readonly N[] | undefined =>
  (node.children as readonly N[] | undefined) ?? loaded.get(node.key);

async function loadChildren(node: N): Promise<void> {
  if (!props.load || loading.has(node.key) || children(node)) return;
  loading.add(node.key);
  failed.delete(node.key);
  try {
    loaded.set(node.key, await props.load(node));
  } catch {
    failed.add(node.key);
  } finally {
    loading.delete(node.key);
  }
}

// --- Open nodes ---------------------------------------------------------------------------

const openKeys = ref(new Set<TreeKey>(props.expanded ?? []));
watch(
  () => props.expanded,
  (value) => {
    if (value) openKeys.value = new Set(value);
  },
);

function setOpen(node: N, open: boolean): void {
  if (!isExpandable(node, children) || open === openKeys.value.has(node.key)) return;
  const next = new Set(openKeys.value);
  if (open) next.add(node.key);
  else next.delete(node.key);
  openKeys.value = next;
  emit("update:expanded", [...next]);
  if (open) void loadChildren(node);
}

const toggle = (node: N) => setOpen(node, !openKeys.value.has(node.key));

// --- Filter ---------------------------------------------------------------------------------

const ownQuery = ref("");
const query = computed(() => (props.query ?? ownQuery.value).trim());
const filtered = computed(() =>
  query.value ? filterTree(props.nodes, query.value, children) : undefined,
);

// --- Rows -----------------------------------------------------------------------------------

/** A row of the list: a node, or the loading or failure line under one. */
type Line =
  | ({ kind: "node"; id: string } & TreeRow<N>)
  | { kind: "loading" | "failed"; id: string; node: N; level: number };

const rowId = (key: TreeKey) => `${treeId}-${String(key)}`;

const lines = computed<Line[]>(() => {
  const rows = visibleRows(props.nodes, {
    children,
    expanded: openKeys.value,
    shown: filtered.value?.shown,
    pathOnly: filtered.value?.path,
  });
  const result: Line[] = [];
  for (const row of rows) {
    result.push({ kind: "node", id: rowId(row.node.key), ...row });
    if (!row.expanded || children(row.node)) continue;
    if (loading.has(row.node.key)) {
      result.push({
        kind: "loading",
        id: `${rowId(row.node.key)}-loading`,
        node: row.node,
        level: row.level + 1,
      });
    } else if (failed.has(row.node.key)) {
      result.push({
        kind: "failed",
        id: `${rowId(row.node.key)}-failed`,
        node: row.node,
        level: row.level + 1,
      });
    }
  }
  return result;
});

const nodeLines = computed(() =>
  lines.value.filter((line): line is Extract<Line, { kind: "node" }> => line.kind === "node"),
);

// --- Selection ------------------------------------------------------------------------------

const checked = computed(
  () =>
    new Set<TreeKey>(
      props.selectionMode === "checkbox" && Array.isArray(props.selection) ? props.selection : [],
    ),
);
const states = computed(() =>
  props.selectionMode === "checkbox"
    ? checkStates(props.nodes, checked.value, children)
    : undefined,
);

const isSelected = (node: N) =>
  props.selectionMode === "single"
    ? props.selection === node.key
    : states.value?.get(node.key) === "checked";

function select(node: N): void {
  if (node.disabled || props.selectionMode === "none") return;
  if (props.selectionMode === "single") {
    if (props.selection !== node.key) emit("update:selection", node.key);
    return;
  }
  emit("update:selection", toggleCascade(props.nodes, checked.value, node, children));
}

// --- Keyboard: one focus stop, the active row --------------------------------------------

const listbox = useListbox({
  count: () => nodeLines.value.length,
  label: (index) => nodeLines.value.at(index)?.node.label ?? "",
  page: 10,
});
const activeLine = computed(() => nodeLines.value.at(listbox.active.value));
const activeId = computed(() => activeLine.value?.id);

// Keep the active row on the same node as the list changes.
watch(nodeLines, (rows, before) => {
  const key = before?.at(listbox.active.value)?.node.key;
  if (key === undefined) return;
  const index = rows.findIndex((row) => row.node.key === key);
  listbox.set(index >= 0 ? index : Math.min(listbox.active.value, rows.length - 1));
});

const scroller = ref<{ scrollToIndex: (index: number) => void }>();
const list = ref<HTMLElement>();

watch(activeId, async (id) => {
  if (!id) return;
  await nextTick();
  if (virtual.value) scroller.value?.scrollToIndex(lines.value.findIndex((line) => line.id === id));
  else document.getElementById(id)?.scrollIntoView?.({ block: "nearest" });
});

function focusKey(key: TreeKey): void {
  const index = nodeLines.value.findIndex((row) => row.node.key === key);
  if (index >= 0) listbox.set(index);
}

function onKeydown(event: KeyboardEvent): boolean {
  const line = activeLine.value;
  if (listbox.onKey(event)) return true;
  if (!line) {
    if (event.key.length === 1 || event.key.startsWith("Arrow")) listbox.first();
    return false;
  }
  const { node } = line;
  switch (event.key) {
    case "ArrowRight":
      if (line.expandable && !line.expanded) setOpen(node, true);
      else if (line.expanded) {
        const first = nodeLines.value[listbox.active.value + 1];
        if (first?.parent?.key === node.key) listbox.move(1);
      }
      break;
    case "ArrowLeft":
      if (line.expanded) setOpen(node, false);
      else if (line.parent) focusKey(line.parent.key);
      break;
    case "*":
      for (const row of nodeLines.value) {
        if (row.parent?.key === line.parent?.key && row.level === line.level)
          setOpen(row.node, true);
      }
      break;
    case "Enter":
      select(node);
      if (!node.disabled) emit("activate", node);
      break;
    case " ":
      select(node);
      break;
    default:
      if (event.ctrlKey || event.metaKey || event.altKey || !listbox.typeahead(event.key))
        return false;
  }
  event.preventDefault();
  return true;
}

function onFocus(): void {
  if (listbox.active.value >= 0) return;
  const selected = nodeLines.value.findIndex((row) => isSelected(row.node));
  if (selected >= 0) listbox.set(selected);
  else listbox.first();
}

// --- Pointer ---------------------------------------------------------------------------------

type NodeLine = Extract<Line, { kind: "node" }>;
const nodeIndex = (line: Line) => nodeLines.value.findIndex((row) => row.id === line.id);

function onLineClick(line: Line): void {
  if (line.kind !== "node") return;
  listbox.set(nodeIndex(line));
  if (phone.value && props.openOnTap && line.expandable && props.selectionMode !== "checkbox") {
    toggle(line.node);
    return;
  }
  select(line.node);
  if (!props.controlled) list.value?.focus();
}

function onLineDblclick(line: Line): void {
  if (line.kind !== "node") return;
  if (line.expandable) toggle(line.node);
  if (!line.node.disabled) emit("activate", line.node);
}

function onLineToggle(line: Line): void {
  if (line.kind !== "node") return;
  listbox.set(nodeIndex(line));
  toggle(line.node);
}

function onLineCheck(line: Line): void {
  if (line.kind !== "node") return;
  listbox.set(nodeIndex(line));
  select(line.node);
}

// --- Drag and drop -------------------------------------------------------------------------

const canDrag = (node: N) =>
  !phone.value &&
  !query.value &&
  (typeof props.draggable === "function" ? props.draggable(node) : props.draggable);

const nodeByKey = (key: string | undefined): N | undefined =>
  key === undefined ? undefined : nodeLines.value.find((row) => String(row.node.key) === key)?.node;

const droppable = (node: N) => node.droppable ?? isExpandable(node, children);

const drag = useDragSort<N>({
  zones: () => [list.value],
  positions: (key) => {
    const target = nodeByKey(key);
    return target && droppable(target) ? ["before", "inside", "after"] : ["before", "after"];
  },
  accept: (target: DropTarget, node) => {
    const over = nodeByKey(target.key);
    return Boolean(over && canMove(node, over, children));
  },
  onDrop: (target, node) => {
    const over = nodeByKey(target.key);
    if (!over) return;
    emit("move", { node, target: over, position: target.position });
    const parent =
      target.position === "inside"
        ? over
        : findNode(props.nodes, over.key, children)?.ancestors.at(-1);
    announce(
      parent
        ? t("common.tree.movedInto", { node: node.label, parent: parent.label })
        : t("common.tree.moved", { node: node.label }),
    );
  },
});

function onRowPointerdown(event: PointerEvent, node: N): void {
  if (!canDrag(node) || event.pointerType !== "mouse") return;
  if ((event.target as HTMLElement).closest(".tree-toggle, .tree-check")) return;
  drag.start(event, node);
}

const dropTarget = computed(() => drag.target.value);

// --- Labels with the filter's matches marked ------------------------------------------

function parts(label: string): { text: string; match: boolean }[] {
  const text = query.value.toLowerCase();
  if (!text) return [{ text: label, match: false }];
  const at = label.toLowerCase().indexOf(text);
  if (at < 0) return [{ text: label, match: false }];
  return [
    { text: label.slice(0, at), match: false },
    { text: label.slice(at, at + text.length), match: true },
    { text: label.slice(at + text.length), match: false },
  ].filter((part) => part.text);
}

function iconOf(line: NodeLine) {
  const { node } = line;
  if (line.expanded && node.openIcon) return node.openIcon;
  if (node.icon) return node.icon;
  if (line.expandable) return line.expanded ? "folder_open" : "folder";
  return undefined;
}

const virtual = computed(() => lines.value.length >= 200);

function lineProps(line: Line, index: number) {
  const node = line.kind === "node" ? (line as NodeLine) : undefined;
  const over = dropTarget.value;
  return {
    kind: line.kind,
    id: line.id,
    label: line.node.label,
    level: line.level,
    setsize: node?.setsize,
    posinset: node?.posinset,
    expandable: node?.expandable ?? false,
    expanded: node?.expanded ?? false,
    loading: loading.has(line.node.key),
    disabled: Boolean(line.node.disabled),
    pathOnly: node?.pathOnly ?? false,
    active: line.id === activeId.value,
    selectionMode: props.selectionMode,
    selected: node ? isSelected(line.node) : false,
    checkState: states.value?.get(line.node.key),
    icon: node ? iconOf(node) : undefined,
    parts: parts(line.node.label),
    drop: over && node && over.key === String(line.node.key) ? over.position : undefined,
    dragged: drag.source.value?.key === line.node.key,
    draggable: node ? canDrag(line.node) : false,
    guides: props.guides && !phone.value,
    node: line.node,
    index,
  };
}
const multiselectable = computed(() => props.selectionMode === "checkbox" || undefined);
const filterCount = computed(() => filtered.value?.matches.size ?? 0);

defineExpose({ onKeydown, onFocus, activeId, focusKey, first: () => listbox.first() });
</script>

<template>
  <div class="tree" :data-dragging="drag.source.value ? '' : undefined">
    <div v-if="props.filter && props.query === undefined" class="tree-filter">
      <Icon name="search" size="m" />
      <input
        v-model="ownQuery"
        class="tree-filter-input"
        type="search"
        :aria-label="t('common.tree.filter')"
        :placeholder="t('common.tree.filter')"
        :aria-controls="treeId"
        @keydown.down.prevent="list?.focus()"
      />
      <button
        v-if="ownQuery"
        type="button"
        class="tree-filter-clear"
        :aria-label="t('common.tree.clearFilter')"
        @click="ownQuery = ''"
      >
        <Icon name="close" size="s" />
      </button>
      <span class="tree-filter-count" role="status">{{
        !query
          ? ""
          : filterCount
            ? t("common.tree.matches", filterCount)
            : t("common.tree.matchesNone")
      }}</span>
    </div>

    <div
      :id="treeId"
      ref="list"
      class="tree-list"
      role="tree"
      :aria-label="props.ariaLabel"
      :aria-multiselectable="multiselectable"
      :aria-activedescendant="props.controlled ? undefined : activeId"
      :aria-busy="loading.size > 0 || undefined"
      :tabindex="props.controlled ? -1 : 0"
      :style="{ maxHeight: virtual ? undefined : props.maxHeight }"
      data-drop-zone="tree"
      @keydown="onKeydown"
      @focus="onFocus"
    >
      <p v-if="query && !nodeLines.length" class="tree-empty" role="presentation">
        {{ t("common.tree.noMatches", { query }) }}
      </p>
      <TransitionGroup v-if="!virtual" name="tree-row" tag="div" class="tree-rows">
        <TreeLine
          v-for="(line, index) in lines"
          :key="line.id"
          v-bind="lineProps(line, index)"
          @row-click="onLineClick(line)"
          @row-dblclick="onLineDblclick(line)"
          @toggle="onLineToggle(line)"
          @check="onLineCheck(line)"
          @retry="loadChildren(line.node)"
          @drag-start="(event: PointerEvent) => onRowPointerdown(event, line.node)"
        >
          <template #node="slot"
            ><slot name="node" v-bind="slot as { node: N; level: number }"
          /></template>
        </TreeLine>
      </TransitionGroup>
      <VirtualScroller
        v-else
        ref="scroller"
        :items="lines"
        :item-size="phone ? '--size-control-l' : '--size-tree-row'"
        :height="props.maxHeight ?? '24rem'"
        role="none"
        item-role="none"
        :item-key="(line) => (line as Line).id"
      >
        <template #default="{ item: line, index }">
          <TreeLine
            v-bind="lineProps(line, index)"
            @row-click="onLineClick(line)"
            @row-dblclick="onLineDblclick(line)"
            @toggle="onLineToggle(line)"
            @check="onLineCheck(line)"
            @retry="loadChildren(line.node)"
            @drag-start="(event: PointerEvent) => onRowPointerdown(event, line.node)"
          >
            <template #node="slot"
              ><slot name="node" v-bind="slot as { node: N; level: number }"
            /></template>
          </TreeLine>
        </template>
      </VirtualScroller>
    </div>
    <Teleport to="body">
      <div
        v-if="drag.source.value && drag.target.value"
        class="tree-ghost"
        aria-hidden="true"
        :style="{ left: `${drag.point.value.x}px`, top: `${drag.point.value.y}px` }"
      >
        <Icon v-if="drag.source.value.icon" :name="drag.source.value.icon" size="m" />
        {{ drag.source.value.label }}
      </div>
    </Teleport>
  </div>
</template>

<style scoped lang="scss" src="./Tree.scss"></style>
