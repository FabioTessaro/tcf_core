<script setup lang="ts">
// The list of options shared by Select (05.19), List box (05.22) and the
// suggestions of Input tags (05.11): role listbox, options with
// aria-selected, group headings (10 caps · 700, 11 on phones) with
// role group. The control that owns it keeps focus and points at the active
// option (aria-activedescendant): this list only draws and reports clicks.
// Rows 32 (rich 44; 44 and 56 on phones); hover surface-2, selected
// accent-subtle with accent text, the active one outlined. Multiple: a check
// box on each row. Matches of the filter are bold.
import { computed, nextTick, watch, ref } from "vue";

import { Icon } from "../../primitives/Icon";

import type { OptionListProps, SelectOption } from "./OptionList.types";
import { optionId } from "./optionId";

const props = withDefaults(defineProps<OptionListProps>(), {
  active: -1,
  multiple: false,
  checkboxes: true,
  highlight: "",
  label: undefined,
  labelledby: undefined,
  rich: false,
  focusable: false,
});

const emit = defineEmits<{
  pick: [option: SelectOption, index: number, event: MouseEvent];
  hover: [index: number];
}>();

const list = ref<HTMLElement>();

interface Row {
  option: SelectOption;
  index: number;
}

const groups = computed(() => {
  const result: { name: string | undefined; rows: Row[] }[] = [];
  props.options.forEach((option, index) => {
    const last = result.at(-1);
    if (last && last.name === option.group) last.rows.push({ option, index });
    else result.push({ name: option.group, rows: [{ option, index }] });
  });
  return result;
});

const chosen = computed(() => new Set(props.selected));

function parts(label: string): { text: string; match: boolean }[] {
  const query = props.highlight.trim().toLowerCase();
  if (!query) return [{ text: label, match: false }];
  const at = label.toLowerCase().indexOf(query);
  if (at < 0) return [{ text: label, match: false }];
  return [
    { text: label.slice(0, at), match: false },
    { text: label.slice(at, at + query.length), match: true },
    { text: label.slice(at + query.length), match: false },
  ].filter((part) => part.text);
}

// Keep the active option in view.
watch(
  () => props.active,
  async (index) => {
    await nextTick();
    if (index < 0) return;
    list.value
      ?.querySelector(`#${CSS.escape(optionId(props.id, index))}`)
      ?.scrollIntoView({ block: "nearest" });
  },
);

function pick(row: Row, event: MouseEvent): void {
  event.preventDefault();
  if (row.option.disabled) return;
  emit("pick", row.option, row.index, event);
}
</script>

<template>
  <ul
    :id="props.id"
    ref="list"
    class="option-list"
    role="listbox"
    :aria-label="props.label"
    :aria-labelledby="props.labelledby"
    :aria-multiselectable="props.multiple || undefined"
    :tabindex="props.focusable ? 0 : -1"
    :data-rich="props.rich || undefined"
  >
    <template v-for="(group, groupIndex) in groups" :key="`${group.name ?? ''}-${groupIndex}`">
      <li v-if="group.name" role="presentation" class="option-list-group">
        <ul
          role="group"
          :aria-labelledby="`${props.id}-group-${groupIndex}`"
          class="option-list-group-list"
        >
          <li
            :id="`${props.id}-group-${groupIndex}`"
            role="presentation"
            class="option-list-heading"
          >
            {{ group.name }}
          </li>
          <li
            v-for="row in group.rows"
            :id="optionId(props.id, row.index)"
            :key="String(row.option.value)"
            role="option"
            class="option-list-option"
            :aria-selected="chosen.has(row.option.value)"
            :aria-disabled="row.option.disabled || undefined"
            :data-active="row.index === props.active || undefined"
            @mousedown.prevent
            @click="pick(row, $event)"
            @pointermove="emit('hover', row.index)"
          >
            <span
              v-if="props.multiple && props.checkboxes"
              class="option-list-check"
              :data-checked="chosen.has(row.option.value) || undefined"
              aria-hidden="true"
              ><Icon v-if="chosen.has(row.option.value)" name="check" size="s"
            /></span>
            <Icon v-if="row.option.icon" :name="row.option.icon" size="l" />
            <span class="option-list-text">
              <span class="option-list-label"
                ><template v-for="(part, partIndex) in parts(row.option.label)" :key="partIndex"
                  ><strong v-if="part.match">{{ part.text }}</strong
                  ><template v-else>{{ part.text }}</template></template
                ></span
              >
              <span v-if="row.option.description" class="option-list-description">{{
                row.option.description
              }}</span>
            </span>
            <span v-if="row.option.meta" class="option-list-meta">{{ row.option.meta }}</span>
          </li>
        </ul>
      </li>
      <template v-else>
        <li
          v-for="row in group.rows"
          :id="optionId(props.id, row.index)"
          :key="String(row.option.value)"
          role="option"
          class="option-list-option"
          :aria-selected="chosen.has(row.option.value)"
          :aria-disabled="row.option.disabled || undefined"
          :data-active="row.index === props.active || undefined"
          @mousedown.prevent
          @click="pick(row, $event)"
          @pointermove="emit('hover', row.index)"
        >
          <span
            v-if="props.multiple && props.checkboxes"
            class="option-list-check"
            :data-checked="chosen.has(row.option.value) || undefined"
            aria-hidden="true"
            ><Icon v-if="chosen.has(row.option.value)" name="check" size="s"
          /></span>
          <Icon v-if="row.option.icon" :name="row.option.icon" size="l" />
          <span class="option-list-text">
            <span class="option-list-label"
              ><template v-for="(part, partIndex) in parts(row.option.label)" :key="partIndex"
                ><strong v-if="part.match">{{ part.text }}</strong
                ><template v-else>{{ part.text }}</template></template
              ></span
            >
            <span v-if="row.option.description" class="option-list-description">{{
              row.option.description
            }}</span>
          </span>
          <span v-if="row.option.meta" class="option-list-meta">{{ row.option.meta }}</span>
        </li>
      </template>
    </template>
  </ul>
</template>

<style scoped lang="scss" src="./OptionList.scss"></style>
