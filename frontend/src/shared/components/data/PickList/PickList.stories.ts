import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import type { PickItem } from "./PickList.types";
import PickList from "./PickList.vue";

const available: PickItem[] = [
  "Print build plate",
  "Remove supports",
  "Heat treatment",
  "Shot peening",
  "CNC finishing",
  "Anodising",
].map((label, index) => ({ key: index + 1, label }));
const chosen: PickItem[] = [
  { key: 10, label: "CT inspection" },
  { key: 11, label: "Release to assembly" },
];

const meta = {
  title: "Data/PickList",
  component: PickList,
  tags: ["autodocs"],
  args: { source: available, target: chosen },
  render: (args) => ({
    components: { PickList },
    setup: () => ({ args, source: ref(args.source), target: ref(args.target) }),
    template: `<div style="max-width: 40rem"><PickList v-bind="args" v-model:source="source" v-model:target="target" /></div>`,
  }),
} satisfies Meta<typeof PickList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Check items, then move them; double-click moves one. Drag between lists, and within Selected. */
export const Default: Story = {};

/** A filter on each list. */
export const Filter: Story = { args: { filter: true } };

/** The chosen list keeps no order. */
export const Unordered: Story = { args: { ordered: false } };

export const Disabled: Story = { args: { disabled: true } };
