<script setup lang="ts">
// Toolbar (06.10): a row of controls acting on the page or a selection.
// Start: find (search, filters; the start slot). Then views and tools in
// groups split by vertical dividers (groups), then More, then the one
// primary action at the far right (the end slot). One row, 48 high (40
// subtle), items 8 apart; icon buttons 32 with tooltips. role toolbar with
// a label; the tools are one tab stop and ← → move between them (roving
// tabindex); fields keep their own stop. Toggle tools have aria-pressed;
// exclusive groups are radio groups. When space runs out the last tools
// fold into More; search and the primary stay.
//
// While rows are selected a contextual bar replaces it (cross-fade 160):
// the count (announced), Clear, and the selection's actions (contextual
// slot). On phones the end slot can move to a bottom action bar (56) where
// the primary takes the rest of the width.
import { computed, nextTick, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { announce, useOverflow, usePhone, useRovingFocus } from "@shared/composables";
import { tokenPx } from "@shared/utils";

import { Button } from "../../primitives/Button";
import Menu from "../../navigation/Menu/Menu.vue";
import type { MenuItem } from "../../navigation/Menu/Menu.types";

import type { ToolbarGroup, ToolbarProps, ToolbarTool } from "./Toolbar.types";

const props = withDefaults(defineProps<ToolbarProps>(), {
  groups: () => [],
  subtle: false,
  selected: 0,
  bottomBar: false,
});

const emit = defineEmits<{
  run: [tool: ToolbarTool, group: ToolbarGroup];
  /** Clear the selection (contextual bar). */
  clear: [];
}>();

defineSlots<{
  start?: () => unknown;
  end?: () => unknown;
  contextual?: () => unknown;
}>();

const { t } = useI18n();
const phone = usePhone();
const root = ref<HTMLElement>();
const row = ref<HTMLElement>();
const toolsBox = ref<HTMLElement>();

const roving = useRovingFocus(root, {
  selector:
    "button:not([data-folded]), a[href]:not([data-folded]), [role='button']:not([data-folded]), [role='radio']:not([data-folded]), [role='switch']",
});

// --- Tools and folding -------------------------------------------------------------------

const flat = computed(() =>
  props.groups.flatMap((group, groupIndex) =>
    group.tools.map((tool, toolIndex) => ({ tool, group, groupIndex, toolIndex })),
  ),
);

const overflow = useOverflow(toolsBox, {
  items: () => [...(toolsBox.value?.querySelectorAll<HTMLElement>("[data-tool]") ?? [])],
  reserve: () => tokenPx("--size-control-m", 36),
  gap: () => tokenPx("--space-2", 8),
});

const visible = computed(() => Math.min(overflow.visible.value, flat.value.length));
const foldedIndex = (groupIndex: number, toolIndex: number): boolean =>
  flat.value.findIndex(
    (entry) => entry.groupIndex === groupIndex && entry.toolIndex === toolIndex,
  ) >= visible.value;

const moreItems = computed<MenuItem[]>(() => {
  const items: MenuItem[] = [];
  let lastGroup = -1;
  for (const entry of flat.value.slice(visible.value)) {
    if (lastGroup >= 0 && entry.groupIndex !== lastGroup) items.push({ kind: "separator" });
    lastGroup = entry.groupIndex;
    const toggle = entry.tool.pressed !== undefined;
    items.push({
      key: `${entry.groupIndex}:${entry.toolIndex}`,
      label: entry.tool.label,
      icon: entry.tool.icon,
      kind: entry.group.exclusive ? "radio" : toggle ? "checkbox" : "item",
      checked: entry.tool.pressed,
      disabled: entry.tool.disabled,
      disabledReason: entry.tool.disabledReason,
      shortcut: entry.tool.shortcut,
    });
  }
  return items;
});

function run(tool: ToolbarTool, group: ToolbarGroup): void {
  if (tool.disabled) return;
  tool.run?.(tool);
  emit("run", tool, group);
}

function onMore(item: MenuItem): void {
  const [g, i] = (item.key ?? "").split(":").map(Number);
  const group = props.groups[g ?? -1];
  const tool = group?.tools[i ?? -1];
  if (group && tool) run(tool, group);
}

watch(
  () => props.groups,
  () => void nextTick(overflow.update),
  { deep: true },
);

// --- Contextual bar ----------------------------------------------------------------------

const contextual = computed(() => props.selected > 0);
watch(
  () => props.selected,
  (count, before) => {
    if (count !== before && count > 0) announce(t("common.selection.count", { count }, count));
  },
);

const showBottom = computed(() => props.bottomBar && phone.value);
</script>

<template>
  <div
    ref="root"
    class="toolbar"
    role="toolbar"
    :aria-label="props.label"
    :data-subtle="props.subtle || undefined"
    :data-contextual="contextual || undefined"
    @keydown="
      (event: KeyboardEvent) =>
        !(event.target as Element).matches('input, textarea, select') && roving.onKeydown(event)
    "
    @focusin="roving.onFocusin"
  >
    <Transition name="toolbar-swap" mode="out-in">
      <div v-if="contextual" key="contextual" class="toolbar-row" data-contextual>
        <Button
          :label="t('common.selection.clear')"
          icon="close"
          icon-only
          fill="text"
          size="s"
          @click="emit('clear')"
        />
        <span class="toolbar-count">{{
          t("common.selection.count", { count: props.selected }, props.selected)
        }}</span>
        <span class="toolbar-spacer" />
        <slot name="contextual" />
      </div>
      <div v-else key="main" ref="row" class="toolbar-row">
        <div v-if="$slots.start" class="toolbar-start"><slot name="start" /></div>
        <div ref="toolsBox" class="toolbar-tools">
          <template v-for="(group, groupIndex) in props.groups" :key="group.key ?? groupIndex">
            <span
              v-if="groupIndex > 0 && !foldedIndex(groupIndex, 0)"
              class="toolbar-divider"
              aria-hidden="true"
            />
            <div
              class="toolbar-group"
              :role="group.exclusive ? 'radiogroup' : 'group'"
              :aria-label="group.label"
            >
              <Button
                v-for="(tool, toolIndex) in group.tools"
                :key="tool.key ?? tool.label"
                data-tool
                :data-folded="foldedIndex(groupIndex, toolIndex) || undefined"
                :aria-hidden="foldedIndex(groupIndex, toolIndex) || undefined"
                :role="group.exclusive ? 'radio' : undefined"
                :aria-checked="group.exclusive ? Boolean(tool.pressed) : undefined"
                :aria-pressed="
                  !group.exclusive && tool.pressed !== undefined ? tool.pressed : undefined
                "
                :data-on="tool.pressed || undefined"
                :label="tool.label"
                :icon="tool.icon"
                :icon-only="Boolean(tool.icon) && !tool.showLabel"
                fill="text"
                :size="props.subtle ? 's' : 'm'"
                :disabled="tool.disabled"
                :disabled-reason="tool.disabledReason"
                :shortcut="tool.shortcut"
                @click="run(tool, group)"
              />
            </div>
          </template>
          <Menu
            v-if="visible < flat.length"
            :items="moreItems"
            :label="t('common.menu.moreLabel', { label: props.label })"
            placement="bottom-end"
            @select="onMore"
            @toggle="onMore"
          >
            <template #trigger="{ props: trigger }">
              <Button
                v-bind="trigger"
                :label="t('common.menu.moreLabel', { label: props.label })"
                icon="more_vert"
                icon-only
                fill="text"
                :size="props.subtle ? 's' : 'm'"
              />
            </template>
          </Menu>
        </div>
        <div v-if="$slots.end && !showBottom" class="toolbar-end"><slot name="end" /></div>
      </div>
    </Transition>
    <div v-if="$slots.end && showBottom && !contextual" class="toolbar-bottom">
      <slot name="end" />
    </div>
  </div>
</template>

<style scoped lang="scss" src="./Toolbar.scss"></style>
