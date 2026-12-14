import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import Chip from "./Chip.vue";

const meta = {
  title: "Primitives/Chip",
  component: Chip,
  tags: ["autodocs"],
  args: { label: "AlSi10Mg", kind: "value", removable: true, disabled: false, selected: false },
  argTypes: { kind: { control: "inline-radio", options: ["value", "filter"] } },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Value: Story = {};

export const Filter: Story = {
  render: (args) => ({
    components: { Chip },
    setup: () => ({ args, on: ref(false) }),
    template: `<Chip v-bind="args" kind="filter" v-model:selected="on" />`,
  }),
  args: { label: "Open" },
};

/** Rest, selected, with an icon, fixed and disabled. Hover and press with the pointer; touch shows the ripple. */
export const States: Story = {
  render: () => ({
    components: { Chip },
    template: `
      <div style="display: grid; gap: var(--space-4)">
        <div style="display: flex; flex-wrap: wrap; gap: var(--space-2)">
          <Chip label="AlSi10Mg" />
          <Chip label="Drawings" icon="folder" />
          <Chip label="Required" :removable="false" />
          <Chip label="Ti6Al4V" disabled />
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: var(--space-2)">
          <Chip label="Open" kind="filter" />
          <Chip label="Mine" kind="filter" selected />
          <Chip label="With icon" kind="filter" icon="filter_list" />
          <Chip label="Archived" kind="filter" disabled />
        </div>
      </div>`,
  }),
};
