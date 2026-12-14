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

const deep: CascadeOption[] = [
  {
    value: "eu",
    label: "Europe",
    children: [
      {
        value: "it",
        label: "Italy",
        children: [
          {
            value: "emr",
            label: "Emilia-Romagna",
            children: [
              {
                value: "mo",
                label: "Modena plant",
                children: [
                  {
                    value: "mo-a",
                    label: "Hall A",
                    children: [
                      { value: "mo-a-1", label: "Line 1 · additive" },
                      { value: "mo-a-2", label: "Line 2 · machining" },
                    ],
                  },
                  {
                    value: "mo-b",
                    label: "Hall B",
                    children: [{ value: "mo-b-1", label: "Line 3 · assembly" }],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

/** Five levels deep, sliding: three columns at most; the earlier ones slide out to the left (the narrow column goes back). */
export const DeepSlide: Story = {
  args: { options: deep, overflow: "slide" },
  render: (args) => ({
    components: { CascadeSelect },
    setup: () => ({ args, value: ref<string | null>("mo-a-1") }),
    template: `<div style="max-width: 24rem; padding-bottom: var(--space-16)"><CascadeSelect v-bind="args" v-model="value" /></div>`,
  }),
};

/** Five levels deep, extending: the menu widens for every level while the screen has room, then slides. */
export const DeepExtend: Story = {
  args: { options: deep, overflow: "extend" },
  render: DeepSlide.render,
};
