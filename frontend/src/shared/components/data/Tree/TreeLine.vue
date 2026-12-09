<script setup lang="ts">
// One line of the tree (10.08): a treeitem with its guides, chevron (a
// spinner while its children load), checkbox, icon and label; or the
// skeleton line under a loading parent, or "Failed · Retry" under one whose
// children failed. Internal to Tree.
import type { IconName } from "@/icon-names";

import { useTexts } from "@shared/composables";
import { vRipple } from "@shared/directives";
import type { DropPosition } from "@shared/composables";

import { SkeletonShape } from "../../feedback/SkeletonShape";
import { Icon } from "../../primitives/Icon";
import { Spinner } from "../../primitives/Spinner";

import type { CheckState } from "./tree-model";
import type { TreeNode, TreeSelectionMode } from "./Tree.types";

const props = defineProps<{
  kind: "node" | "loading" | "failed";
  id: string;
  label: string;
  level: number;
  setsize?: number;
  posinset?: number;
  expandable: boolean;
  expanded: boolean;
  loading: boolean;
  disabled: boolean;
  pathOnly: boolean;
  active: boolean;
  selectionMode: TreeSelectionMode;
  selected: boolean;
  checkState?: CheckState;
  icon?: IconName;
  parts: readonly { text: string; match: boolean }[];
  drop?: DropPosition;
  dragged: boolean;
  draggable: boolean;
  guides: boolean;
  node: TreeNode;
  index: number;
}>();

const emit = defineEmits<{
  "row-click": [];
  "row-dblclick": [];
  toggle: [];
  check: [];
  retry: [];
  "drag-start": [event: PointerEvent];
}>();

defineSlots<{ node?(props: { node: TreeNode; level: number }): unknown }>();

const { t } = useTexts();

const ariaChecked = () =>
  props.selectionMode === "checkbox"
    ? props.checkState === "mixed"
      ? "mixed"
      : props.checkState === "checked"
    : undefined;
</script>

<template>
  <div
    v-if="props.kind === 'node'"
    :id="props.id"
    v-ripple
    class="tree-line"
    role="treeitem"
    :aria-level="props.level"
    :aria-setsize="props.setsize"
    :aria-posinset="props.posinset"
    :aria-expanded="props.expandable ? props.expanded : undefined"
    :aria-selected="props.selectionMode === 'single' ? props.selected : undefined"
    :aria-checked="ariaChecked()"
    :aria-disabled="props.disabled || undefined"
    :aria-busy="props.loading || undefined"
    :data-active="props.active || undefined"
    :data-selected="(props.selectionMode === 'single' && props.selected) || undefined"
    :data-path="props.pathOnly || undefined"
    :data-drop="props.drop"
    :data-dragged="props.dragged || undefined"
    :data-draggable="props.draggable || undefined"
    :data-guides="props.guides || undefined"
    :data-drag-key="String(props.node.key)"
    :style="{ '--tree-level': props.level }"
    @mousedown.prevent
    @click="emit('row-click')"
    @dblclick="emit('row-dblclick')"
    @pointerdown="emit('drag-start', $event)"
  >
    <span class="tree-guides" aria-hidden="true">
      <span v-for="guide in props.level - 1" :key="guide" class="tree-guide" />
    </span>
    <span class="tree-toggle" aria-hidden="true" @click.stop="emit('toggle')">
      <Spinner v-if="props.loading" size="s" decorative />
      <Icon v-else-if="props.expandable" class="tree-chevron" name="chevron_right" size="m" />
    </span>
    <span
      v-if="props.selectionMode === 'checkbox'"
      class="tree-check"
      :data-state="props.checkState"
      aria-hidden="true"
      @click.stop="emit('check')"
    >
      <Icon v-if="props.checkState === 'checked'" name="check" size="s" />
      <Icon v-else-if="props.checkState === 'mixed'" name="remove" size="s" />
    </span>
    <Icon v-if="props.icon" class="tree-icon" :name="props.icon" size="m" />
    <span class="tree-label"
      ><template v-for="(part, partIndex) in props.parts" :key="partIndex"
        ><mark v-if="part.match" class="tree-match">{{ part.text }}</mark
        ><template v-else>{{ part.text }}</template></template
      ></span
    >
    <slot name="node" :node="props.node" :level="props.level" />
  </div>
  <div
    v-else
    class="tree-line tree-status"
    role="none"
    :data-kind="props.kind"
    :style="{ '--tree-level': props.level }"
  >
    <span class="tree-guides" aria-hidden="true" />
    <span class="tree-toggle" aria-hidden="true" />
    <SkeletonShape v-if="props.kind === 'loading'" width="40%" />
    <span v-else class="tree-failed">
      <Icon name="error" size="s" filled />
      {{ t("common.tree.failed") }} ·
      <button type="button" class="tree-retry" @click="emit('retry')">
        {{ t("common.tree.retry") }}
      </button>
    </span>
  </div>
</template>

<style scoped lang="scss" src="./TreeLine.scss"></style>
