<script setup lang="ts">
// Organisation chart (10.04): people, teams or units as a tree of nodes
// joined by elbow lines, top-down. A node's content is a slot: a person by
// default (initials on an ink square, name and role), a team, a label, or
// anything compact. A node may draw its children as a column under it
// instead of a row (OrgNode.stack, for very wide levels).
//
// Desktop: the chart sits on a dotted canvas that pans (drag on empty
// canvas) and zooms 25–200 % (Ctrl + wheel, or the + − buttons, Fit shows
// everything; 200 ms), the zoom shown bottom left. Collapsing is optional
// (collapsible): a toggle under each parent shows "−" when open and the
// hidden count when collapsed; toggling keeps the clicked node in place.
// Single selection (optional): the accent top edge. Lazy levels load when
// opened (`load`), the toggle spinning meanwhile.
//
// Phones: an indented list (rows 44, indent 16) from the roots: tap a name
// to select (and open) the person, the chevron to open the level.
//
// A tree (aria-label) of treeitems with aria-level, aria-expanded, and a
// name of the node's name and detail ("M. Rossi, Head of design"), plus
// "5 people hidden" when collapsed. One tab stop. Desktop keys: ↑ parent,
// ↓ first child, ← → siblings; phone list: ↑ ↓ rows, → open or first
// child, ← close or parent. Enter selects, Space toggles, Home / End.
import { computed, nextTick, onMounted, provide, ref, shallowRef, watch } from "vue";
import { useI18n } from "vue-i18n";

import { announce, useFieldId, usePhone } from "@shared/composables";

import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";
import { Spinner } from "../../primitives/Spinner";

import { orgChartKey } from "./org-context";
import {
  clampZoom,
  hasChildren,
  hiddenCount,
  locate,
  openable,
  stepZoom,
  visibleRows,
  type ChildrenOf,
  type Key,
} from "./org-model";
import type { OrgChartProps, OrgNode } from "./OrgChart.types";
import OrgChartBranch from "./OrgChartBranch.vue";
import OrgChartCard from "./OrgChartCard.vue";

const props = withDefaults(defineProps<OrgChartProps>(), {
  selection: undefined,
  selectable: true,
  expanded: undefined,
  collapsible: true,
  load: undefined,
  height: undefined,
});

const emit = defineEmits<{
  "update:selection": [key: Key];
  "update:expanded": [keys: Key[]];
  /** A node was clicked, tapped or chosen with Enter: open the person or team. */
  activate: [node: OrgNode];
}>();

defineSlots<{ node?(props: { node: OrgNode; level: number }): unknown }>();

const { t } = useI18n();
const phone = usePhone();
const id = useFieldId("org-chart");

// --- Tree state -----------------------------------------------------------------------

const loaded = shallowRef(new Map<Key, OrgNode[]>());
const children: ChildrenOf = (node) => node.children ?? loaded.value.get(node.key);

const ownOpen = shallowRef(new Set<Key>(props.expanded ?? openable(props.nodes, children)));
watch(
  () => props.expanded,
  (keys) => keys && (ownOpen.value = new Set(keys)),
);
const loading = shallowRef(new Set<Key>());
const ownSelection = ref<Key | undefined>(props.selection);
watch(
  () => props.selection,
  (key) => (ownSelection.value = key),
);

const isOpen = (key: Key) => ownOpen.value.has(key);
const hasToggle = (node: OrgNode) => props.collapsible && hasChildren(node, children);

function setOpen(key: Key, open: boolean): void {
  const next = new Set(ownOpen.value);
  if (open) next.add(key);
  else next.delete(key);
  ownOpen.value = next;
  emit("update:expanded", [...next]);
}

const hidden = (node: OrgNode) => hiddenCount(node, children);

function label(node: OrgNode): string {
  const parts = [node.name];
  if (node.detail) parts.push(node.detail);
  if (hasChildren(node, children) && !isOpen(node.key)) {
    const count = hidden(node);
    if (count) parts.push(t("common.orgChart.hidden", { count }, count));
  }
  return parts.join(", ");
}

async function toggle(node: OrgNode): Promise<void> {
  if (!hasToggle(node) || loading.value.has(node.key)) return;
  const keep = keepInPlace(node.key);
  if (isOpen(node.key)) {
    setOpen(node.key, false);
  } else {
    if (!children(node) && props.load) {
      loading.value = new Set([...loading.value, node.key]);
      try {
        const kids = await props.load(node);
        loaded.value = new Map(loaded.value).set(node.key, kids);
      } catch {
        announce(t("common.tree.failed"));
        return;
      } finally {
        const rest = new Set(loading.value);
        rest.delete(node.key);
        loading.value = rest;
      }
    }
    setOpen(node.key, true);
  }
  await nextTick();
  keep();
}

function select(node: OrgNode): void {
  focusKey.value = node.key;
  if (node.disabled) return;
  if (props.selectable) {
    ownSelection.value = node.key;
    emit("update:selection", node.key);
  }
  emit("activate", node);
}

// --- Focus and keys ---------------------------------------------------------------------

const focusKey = ref<Key | undefined>(props.selection ?? props.nodes[0]?.key);
watch(
  () => props.nodes,
  (nodes) => {
    if (focusKey.value === undefined || !locate(nodes, focusKey.value, children)) {
      focusKey.value = nodes[0]?.key;
    }
  },
);

const root = ref<HTMLElement>();
const tree = ref<HTMLElement>();

const element = (key: Key) =>
  [...(tree.value?.querySelectorAll<HTMLElement>("[role=treeitem]") ?? [])].find(
    (item) => item.dataset.key === String(key),
  );

function focusNode(key: Key | undefined): void {
  if (key === undefined) return;
  focusKey.value = key;
  nextTick(() => {
    const item = element(key);
    item?.focus({ preventScroll: !phone.value });
    if (!phone.value && item) reveal(item);
  });
}

function onFocusin(event: FocusEvent): void {
  const key = (event.target as HTMLElement).closest<HTMLElement>("[role=treeitem]")?.dataset.key;
  const node = key === undefined ? undefined : findNode(key);
  if (node) focusKey.value = node.key;
}

/** The node whose key reads KEY in the DOM. */
function findNode(key: string): OrgNode | undefined {
  const search = (list: readonly OrgNode[]): OrgNode | undefined => {
    for (const node of list) {
      if (String(node.key) === key) return node;
      const found = search(children(node) ?? []);
      if (found) return found;
    }
    return undefined;
  };
  return search(props.nodes);
}

/** The place of the focused node (keys compared as strings, as the DOM has them). */
function placeOf(key: Key | undefined) {
  if (key === undefined) return undefined;
  return locate(props.nodes, key, children);
}

function onKeydown(event: KeyboardEvent): void {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const place = placeOf(focusKey.value);
  if (!place) return;
  const { node } = place;
  const kids = isOpen(node.key) ? (children(node) ?? []) : [];
  let next: Key | undefined;
  const list = rows.value;
  const at = list.findIndex((row) => row.node.key === node.key);

  switch (event.key) {
    case "Enter":
      select(node);
      break;
    case " ":
      void toggle(node);
      break;
    case "Home":
      next = phone.value ? list[0]?.node.key : place.siblings[0]?.key;
      break;
    case "End":
      next = phone.value ? list.at(-1)?.node.key : place.siblings.at(-1)?.key;
      break;
    case "ArrowUp":
      next = phone.value ? list[at - 1]?.node.key : place.parent?.key;
      break;
    case "ArrowDown":
      next = phone.value ? list[at + 1]?.node.key : kids[0]?.key;
      break;
    case "ArrowLeft":
      if (!phone.value) next = place.siblings[place.index - 1]?.key;
      else if (kids.length && hasToggle(node)) void toggle(node);
      else next = place.parent?.key;
      break;
    case "ArrowRight":
      if (!phone.value) next = place.siblings[place.index + 1]?.key;
      else if (!kids.length && hasToggle(node)) void toggle(node);
      else next = kids[0]?.key;
      break;
    default:
      return;
  }
  event.preventDefault();
  if (next !== undefined) focusNode(next);
}

// --- Phone: the indented list ---------------------------------------------------------

const rows = computed(() => visibleRows(props.nodes, ownOpen.value, children));

// --- Canvas: pan and zoom -------------------------------------------------------------

const canvas = ref<HTMLElement>();
const stage = ref<HTMLElement>();
const zoom = ref(1);
const pan = ref({ x: 0, y: 0 });
const animate = ref(false);
const panning = ref(false);
/** Space around the chart when fitting (px). */
const margin = 24;

function settle(): void {
  animate.value = true;
  window.setTimeout(() => (animate.value = false), 220);
}

function zoomAt(next: number, x: number, y: number): void {
  const value = clampZoom(next);
  const ratio = value / zoom.value;
  pan.value = { x: x - (x - pan.value.x) * ratio, y: y - (y - pan.value.y) * ratio };
  zoom.value = value;
}

function zoomStep(direction: 1 | -1): void {
  const box = canvas.value?.getBoundingClientRect();
  settle();
  zoomAt(stepZoom(zoom.value, direction), (box?.width ?? 0) / 2, (box?.height ?? 0) / 2);
}

function fit(animated = true): void {
  if (!canvas.value || !stage.value) return;
  const width = stage.value.offsetWidth;
  const height = stage.value.offsetHeight;
  const box = canvas.value.getBoundingClientRect();
  if (!width || !height || !box.width) return;
  const value = clampZoom(
    Math.min(1, (box.width - 2 * margin) / width, (box.height - 2 * margin) / height),
  );
  if (animated) settle();
  zoom.value = value;
  pan.value = {
    x: (box.width - width * value) / 2,
    y: Math.max(margin, (box.height - height * value) / 2),
  };
}

/** Keep a node where it is while the chart around it changes. */
function keepInPlace(key: Key): () => void {
  const before = phone.value
    ? undefined
    : element(key)?.querySelector(".org-node")?.getBoundingClientRect();
  return () => {
    const after = element(key)?.querySelector(".org-node")?.getBoundingClientRect();
    if (!before || !after) return;
    pan.value = {
      x: pan.value.x + before.left - after.left,
      y: pan.value.y + before.top - after.top,
    };
  };
}

/** Pan so ITEM's node is in view (keyboard focus). */
function reveal(item: HTMLElement): void {
  const box = canvas.value?.getBoundingClientRect();
  const node = item.querySelector(".org-node")?.getBoundingClientRect();
  if (!box || !node) return;
  let dx = 0;
  let dy = 0;
  if (node.left < box.left + margin) dx = box.left + margin - node.left;
  else if (node.right > box.right - margin) dx = box.right - margin - node.right;
  if (node.top < box.top + margin) dy = box.top + margin - node.top;
  else if (node.bottom > box.bottom - margin) dy = box.bottom - margin - node.bottom;
  if (!dx && !dy) return;
  settle();
  pan.value = { x: pan.value.x + dx, y: pan.value.y + dy };
}

let drag: { id: number; x: number; y: number; from: { x: number; y: number } } | undefined;

function onPointerdown(event: PointerEvent): void {
  const target = event.target as HTMLElement;
  if (event.button > 0 || target.closest(".org-node, .org-toggle, .org-chart-controls")) return;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, from: { ...pan.value } };
  canvas.value?.setPointerCapture?.(event.pointerId);
  panning.value = true;
}

function onPointermove(event: PointerEvent): void {
  if (!drag || event.pointerId !== drag.id) return;
  pan.value = { x: drag.from.x + event.clientX - drag.x, y: drag.from.y + event.clientY - drag.y };
}

function onPointerup(event: PointerEvent): void {
  if (!drag || event.pointerId !== drag.id) return;
  drag = undefined;
  panning.value = false;
}

function onWheel(event: WheelEvent): void {
  if (!event.ctrlKey && !event.metaKey) return;
  event.preventDefault();
  const box = canvas.value?.getBoundingClientRect();
  if (!box) return;
  const factor = event.deltaY < 0 ? 1.1 : 1 / 1.1;
  zoomAt(zoom.value * factor, event.clientX - box.left, event.clientY - box.top);
}

onMounted(() => {
  canvas.value?.addEventListener("wheel", onWheel, { passive: false });
  nextTick(() => fit(false));
});
watch(phone, (value) => !value && nextTick(() => fit(false)));

const stageStyle = computed(() => ({
  transform: `translate(${pan.value.x}px, ${pan.value.y}px) scale(${zoom.value})`,
}));
const zoomText = computed(() =>
  t("common.orgChart.zoomLevel", { value: Math.round(zoom.value * 100) }),
);

// The branches read the chart's state through this.
provide(orgChartKey, {
  children,
  isOpen,
  isLoading: (key) => loading.value.has(key),
  hasToggle,
  selectable: () => props.selectable,
  selection: ownSelection,
  focusKey,
  label,
  hidden,
  toggle: (node) => void toggle(node),
  select,
});
</script>

<template>
  <div
    ref="root"
    class="org-chart"
    :data-phone="phone || undefined"
    :style="props.height ? { '--org-canvas-height': props.height } : undefined"
  >
    <p :id="`${id}-help`" class="org-chart-help">{{ t("common.orgChart.help") }}</p>

    <ul
      v-if="phone"
      ref="tree"
      class="org-list"
      role="tree"
      :aria-label="props.ariaLabel"
      @keydown="onKeydown"
      @focusin="onFocusin"
    >
      <li
        v-for="row in rows"
        :key="row.node.key"
        class="org-row"
        role="treeitem"
        :aria-level="row.level"
        :aria-setsize="row.setsize"
        :aria-posinset="row.posinset"
        :aria-expanded="hasChildren(row.node, children) ? isOpen(row.node.key) : undefined"
        :aria-selected="props.selectable ? ownSelection === row.node.key : undefined"
        :aria-disabled="row.node.disabled || undefined"
        :aria-busy="loading.has(row.node.key) || undefined"
        :aria-label="label(row.node)"
        :tabindex="focusKey === row.node.key ? 0 : -1"
        :data-key="String(row.node.key)"
        :data-selected="ownSelection === row.node.key || undefined"
        :style="{ '--org-level': row.level - 1 }"
        @click="select(row.node)"
      >
        <span class="org-row-chevron" aria-hidden="true" @click.stop="toggle(row.node)">
          <Spinner v-if="loading.has(row.node.key)" size="s" decorative immediate />
          <Icon
            v-else-if="hasToggle(row.node)"
            class="org-row-icon"
            name="chevron_right"
            size="m"
            :data-open="isOpen(row.node.key) || undefined"
          />
        </span>
        <slot name="node" :node="row.node" :level="row.level">
          <OrgChartCard :node="row.node" />
        </slot>
      </li>
    </ul>

    <div
      v-else
      ref="canvas"
      class="org-chart-canvas"
      :data-panning="panning || undefined"
      @pointerdown="onPointerdown"
      @pointermove="onPointermove"
      @pointerup="onPointerup"
      @pointercancel="onPointerup"
    >
      <div
        ref="stage"
        class="org-chart-stage"
        :data-animate="animate || undefined"
        :style="stageStyle"
      >
        <ul
          ref="tree"
          class="org-chart-tree"
          role="tree"
          :aria-label="props.ariaLabel"
          :aria-describedby="`${id}-help`"
          @keydown="onKeydown"
          @focusin="onFocusin"
        >
          <OrgChartBranch
            v-for="node in props.nodes"
            :key="node.key"
            :node="node"
            :level="1"
            :stacked="false"
          >
            <template v-if="$slots.node" #node="scope">
              <slot name="node" v-bind="scope" />
            </template>
          </OrgChartBranch>
        </ul>
      </div>

      <div class="org-chart-controls" role="group" :aria-label="t('common.orgChart.zoom')">
        <Button
          :label="t('common.orgChart.zoomIn')"
          icon="add"
          icon-only
          fill="text"
          severity="secondary"
          size="s"
          :disabled="zoom >= 2"
          @click="zoomStep(1)"
        />
        <Button
          :label="t('common.orgChart.zoomOut')"
          icon="remove"
          icon-only
          fill="text"
          severity="secondary"
          size="s"
          :disabled="zoom <= 0.25"
          @click="zoomStep(-1)"
        />
        <Button
          :label="t('common.orgChart.fit')"
          icon="fit_screen"
          icon-only
          fill="text"
          severity="secondary"
          size="s"
          @click="fit()"
        />
      </div>
      <output class="org-chart-zoom" aria-live="off">{{ zoomText }}</output>
    </div>
  </div>
</template>

<style scoped lang="scss" src="./OrgChart.scss"></style>
