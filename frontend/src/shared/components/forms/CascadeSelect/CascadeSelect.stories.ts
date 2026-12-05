import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import type { CascadeOption } from "./CascadeSelect.types";
import CascadeSelect from "./CascadeSelect.vue";

const sites: CascadeOption[] = [
  {
    value: "eu",
    label: "Europe",
    icon: "account_tree",
    children: [
      {
        value: "it",
        label: "Italy",
        children: [
          { value: "mo", label: "Modena plant" },
          { value: "bs", label: "Brescia foundry" },
        ],
      },
      { value: "de", label: "Germany", children: [{ value: "st", label: "Stuttgart office" }] },
      { value: "fr", label: "France", disabled: true },
    ],
  },
  {
    value: "na",
    label: "North America",
    icon: "account_tree",
    children: [
      {
        value: "us",
        label: "United States",
        children: [{ value: "de-mi", label: "Detroit plant" }],
      },
    ],
  },
];

const meta = {
  title: "Forms/CascadeSelect",
  component: CascadeSelect,
  tags: ["autodocs"],
  args: { ariaLabel: "Site", options: sites, placeholder: "Choose a site", clearable: true },
  render: (args) => ({
    components: { CascadeSelect },
    setup: () => ({ args, value: ref<string | null>("mo") }),
    template: `<div style="max-width: 24rem; padding-bottom: var(--space-16)"><CascadeSelect v-bind="args" v-model="value" /></div>`,
  }),
} satisfies Meta<typeof CascadeSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Columns, one per level: ↑ ↓ move, → opens, ← goes back, Enter picks a leaf. The field shows the path. On phones: a drill-down. */
export const Default: Story = {};
