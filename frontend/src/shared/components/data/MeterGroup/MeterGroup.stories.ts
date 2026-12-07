import type { Meta, StoryObj } from "@storybook/vue3-vite";

import MeterGroup from "./MeterGroup.vue";

const meta = {
  title: "Data/MeterGroup",
  component: MeterGroup,
  tags: ["autodocs"],
  args: {
    label: "Intake system · mass",
    parts: [
      { label: "Housing", value: 1.24 },
      { label: "Runners", value: 0.84 },
      { label: "Flanges", value: 0.36 },
      { label: "Fasteners", value: 0.12 },
    ],
    max: 3,
    unit: "kg",
    decimals: 2,
  },
  render: (args) => ({
    components: { MeterGroup },
    setup: () => ({ args }),
    template: `<div style="max-width: 36rem; padding: 12px; background: var(--color-surface)"><MeterGroup v-bind="args" /></div>`,
  }),
} satisfies Meta<typeof MeterGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 8 px with the legend; hover a segment for its value. */
export const Default: Story = {};

/** 4 px; how a batch of tests ended (words, not red and green alone). */
export const Compact: Story = {
  args: {
    label: "Test runs",
    compact: true,
    max: undefined,
    unit: undefined,
    decimals: undefined,
    parts: [
      { label: "Passed", value: 42 },
      { label: "Running", value: 6 },
      { label: "Failed", value: 3 },
    ],
  },
};

/** Past six parts, the smaller ones join "Other". */
export const Other: Story = {
  args: {
    label: "Cost by supplier",
    max: undefined,
    unit: "k€",
    decimals: 0,
    parts: [42, 31, 18, 12, 9, 5, 3, 2].map((value, index) => ({
      label: `Supplier ${index + 1}`,
      value,
    })),
  },
};

/** One column per item. */
export const Vertical: Story = {
  args: {
    label: "Test runs per day",
    max: undefined,
    unit: undefined,
    decimals: undefined,
    parts: [
      { label: "Passed", value: 0 },
      { label: "Running", value: 0 },
      { label: "Failed", value: 0 },
    ],
    columns: [
      { label: "Mon", values: [12, 6, 3] },
      { label: "Tue", values: [8, 4, 2] },
      { label: "Wed", values: [16, 6, 3] },
      { label: "Thu", values: [5, 3, 3] },
    ],
  },
};
