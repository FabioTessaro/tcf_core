import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import type { SelectOption } from "../OptionList";

import ListBox from "./ListBox.vue";

const drawings: SelectOption[] = Array.from({ length: 14 }, (_, index) => ({
  value: `TCF-INL-04${String(20 + index)}`,
  label: `TCF-INL-04${String(20 + index)}`,
  description: index % 2 ? "Plenum, upper" : "Runner, lower",
  disabled: index === 5,
}));

const meta = {
  title: "Forms/ListBox",
  component: ListBox,
  tags: ["autodocs"],
  args: { ariaLabel: "Drawings", options: drawings, rows: 6 },
  render: (args) => ({
    components: { ListBox },
    setup: () => ({ args, value: ref(null) }),
    template: `<div style="max-width: 24rem"><ListBox v-bind="args" v-model="value" /></div>`,
  }),
} satisfies Meta<typeof ListBox>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Always open; one tab stop; moving is choosing. */
export const Default: Story = {};

/** With a filter above the list. */
export const Filter: Story = { args: { filter: true } };

/** Several, ticked; Shift-click selects a range. */
export const Multiple: Story = {
  args: { multiple: true },
  render: (args) => ({
    components: { ListBox },
    setup: () => ({ args, value: ref([]) }),
    template: `<div style="max-width: 24rem"><ListBox v-bind="args" v-model="value" /></div>`,
  }),
};

/** Highlight only (no boxes): a count with Clear above the list. */
export const Highlight: Story = { ...Multiple, args: { multiple: true, checkboxes: false } };
