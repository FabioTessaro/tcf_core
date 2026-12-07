import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import type { OrderItem } from "./OrderList.types";
import OrderList from "./OrderList.vue";

const steps: OrderItem[] = [
  { key: 1, label: "Print build plate" },
  { key: 2, label: "Remove supports" },
  { key: 3, label: "Heat treatment" },
  { key: 4, label: "CNC finishing" },
  { key: 5, label: "CT inspection" },
  { key: 6, label: "Release" },
];

const meta = {
  title: "Data/OrderList",
  component: OrderList,
  tags: ["autodocs"],
  args: { modelValue: steps, title: "Process steps" },
  render: (args) => ({
    components: { OrderList },
    setup: () => ({ args, items: ref(args.modelValue) }),
    template: `<div style="max-width: 22rem"><OrderList v-bind="args" v-model="items" /></div>`,
  }),
} satisfies Meta<typeof OrderList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Drag the handle, or select and use the buttons; Ctrl + ↑ ↓ moves the focused item. */
export const Default: Story = {};

/** Checked items move as a block. */
export const Checkboxes: Story = { args: { checkboxes: true } };

/** Matches are highlighted; moving is off while filtered. */
export const Filter: Story = { args: { filter: true } };

export const Disabled: Story = { args: { disabled: true } };
