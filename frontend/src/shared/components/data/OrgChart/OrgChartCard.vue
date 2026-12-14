<script setup lang="ts">
// A node's built-in content (10.04.1): a person (initials on an ink square,
// 24; the name 13 / 600 over the role), a team (a team icon, the name over
// its detail) or a label (the name only). Text is cut with an ellipsis to
// the node's 160. Internal to OrgChart; the chart's node slot replaces it.
import { Avatar } from "../../primitives/Avatar";
import { Icon } from "../../primitives/Icon";

import type { OrgNode } from "./OrgChart.types";

const props = defineProps<{ node: OrgNode }>();
</script>

<template>
  <span class="org-card" :data-kind="props.node.kind ?? 'person'">
    <Avatar
      v-if="(props.node.kind ?? 'person') === 'person'"
      :name="props.node.name"
      :src="props.node.src"
      size="s"
      decorative
    />
    <Icon
      v-else-if="props.node.kind === 'team' || props.node.icon"
      class="org-card-icon"
      :name="props.node.icon ?? 'group'"
      size="s"
    />
    <span class="org-card-text">
      <span class="org-card-name">{{ props.node.name }}</span>
      <span v-if="props.node.detail && props.node.kind !== 'label'" class="org-card-detail">{{
        props.node.detail
      }}</span>
    </span>
  </span>
</template>

<style scoped lang="scss" src="./OrgChartCard.scss"></style>
