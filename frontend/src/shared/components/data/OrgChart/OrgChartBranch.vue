<script setup lang="ts">
// One node of the desktop chart and, under it, its children (10.04): a
// treeitem holding the node box, the stem with the collapse toggle, and a
// group of branches: a row, or a column when the node has `stack` (see
// OrgNode.stack). Recursive; internal to OrgChart, which owns the state.
import { computed, inject } from "vue";

import { Icon } from "../../primitives/Icon";
import { Spinner } from "../../primitives/Spinner";

import { orgChartKey } from "./org-context";
import type { OrgNode } from "./OrgChart.types";
import OrgChartCard from "./OrgChartCard.vue";

defineOptions({ name: "OrgChartBranch" });

const props = defineProps<{
  node: OrgNode;
  level: number;
  /** In a stacked parent's column: drawn with the spine's elbow. */
  stacked: boolean;
}>();

defineSlots<{ node?(props: { node: OrgNode; level: number }): unknown }>();

const chart = inject(orgChartKey);
if (!chart) throw new Error("OrgChartBranch is internal to OrgChart");

const kids = computed(() => chart.children(props.node) ?? []);
const open = computed(() => chart.isOpen(props.node.key) && kids.value.length > 0);
const toggle = computed(() => chart.hasToggle(props.node));
const expandable = computed(() => toggle.value || kids.value.length > 0);
const selected = computed(() => chart.selection.value === props.node.key);
const loading = computed(() => chart.isLoading(props.node.key));
const hidden = computed(() => chart.hidden(props.node));
</script>

<template>
  <li
    class="org-branch"
    role="treeitem"
    :aria-level="props.level"
    :aria-expanded="expandable ? open : undefined"
    :aria-selected="chart.selectable() ? selected : undefined"
    :aria-disabled="props.node.disabled || undefined"
    :aria-busy="loading || undefined"
    :aria-label="chart.label(props.node)"
    :tabindex="chart.focusKey.value === props.node.key ? 0 : -1"
    :data-key="String(props.node.key)"
    :data-stacked="props.stacked || undefined"
  >
    <div class="org-node-wrap">
      <div
        class="org-node"
        :data-selected="selected || undefined"
        :data-disabled="props.node.disabled || undefined"
        @click="chart.select(props.node)"
      >
        <slot name="node" :node="props.node" :level="props.level">
          <OrgChartCard :node="props.node" />
        </slot>
      </div>
      <span
        v-if="toggle || open"
        class="org-stem"
        :data-toggle="toggle || undefined"
        :data-open="open || undefined"
        aria-hidden="true"
      >
        <span v-if="toggle" class="org-toggle" @click.stop="chart.toggle(props.node)">
          <Spinner v-if="loading" size="s" decorative immediate />
          <Icon v-else-if="open" name="remove" size="s" />
          <span v-else-if="hidden" class="org-toggle-count">{{ hidden }}</span>
          <Icon v-else name="add" size="s" />
        </span>
      </span>
    </div>
    <Transition name="org-fade">
      <ul v-if="open" class="org-children" role="group" :data-stack="props.node.stack || undefined">
        <OrgChartBranch
          v-for="child in kids"
          :key="child.key"
          :node="child"
          :level="props.level + 1"
          :stacked="!!props.node.stack"
        >
          <template v-if="$slots.node" #node="scope">
            <slot name="node" v-bind="scope" />
          </template>
        </OrgChartBranch>
      </ul>
    </Transition>
  </li>
</template>

<style scoped lang="scss" src="./OrgChartBranch.scss"></style>
