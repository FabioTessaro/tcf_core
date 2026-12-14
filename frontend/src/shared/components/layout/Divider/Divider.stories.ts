import type { Meta, StoryObj } from "@storybook/vue3-vite";

import Divider from "./Divider.vue";

const meta = {
  title: "Layout/Divider",
  component: Divider,
  tags: ["autodocs"],
  args: {
    variant: "default",
    orientation: "horizontal",
    labelPosition: "center",
    spacing: "default",
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["default", "strong", "dashed", "slanted"] },
    orientation: { control: "inline-radio", options: ["horizontal", "vertical"] },
    labelPosition: { control: "inline-radio", options: ["center", "start"] },
    spacing: { control: "inline-radio", options: ["none", "default", "section"] },
  },
} satisfies Meta<typeof Divider>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A hairline between blocks of one section. */
export const Default: Story = {
  render: (args) => ({
    components: { Divider },
    setup: () => ({ args }),
    template: `<p class="type-body">Geometry</p><Divider v-bind="args" /><p class="type-body">Material</p>`,
  }),
};

/** Every variant, with and without a label. */
export const Variants: Story = {
  render: () => ({
    components: { Divider },
    template: `
      <div style="display: grid; gap: var(--space-2)">
        <Divider />
        <Divider variant="strong" />
        <Divider variant="dashed" />
        <Divider variant="slanted" orientation="horizontal" />
        <Divider label="Or" />
        <Divider label="Or" variant="slanted" orientation="horizontal" />
        <Divider label="Revision C" label-position="start" variant="strong" />
      </div>`,
  }),
};

/** Vertical, between items of a row. */
export const Vertical: Story = {
  render: () => ({
    components: { Divider },
    template: `
      <div style="display: flex; align-items: center; height: 2rem" class="type-body-s">
        <span>Rev C</span><Divider orientation="vertical" /><span>AlSi10Mg</span><Divider orientation="vertical" /><span>Released</span>
      </div>
      <div style="display: flex; align-items: center; gap: var(--space-2); margin-top: var(--space-4)" class="type-body-s">
        <span>Plant</span><Divider variant="slanted" /><span>Line 3</span><Divider variant="slanted" /><span>Cell 12</span>
      </div>
      <div style="display: flex; align-items: center; gap: var(--space-4); margin-top: var(--space-4)" class="type-body-s">
        <span>Design</span><Divider variant="slanted" label="then" /><span>Review</span>
        <Divider orientation="vertical" label="or" /><span>Release</span>
      </div>`,
  }),
};
