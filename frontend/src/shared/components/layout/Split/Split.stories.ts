import type { Meta, StoryObj } from "@storybook/vue3-vite";

import Split from "./Split.vue";

const meta = {
  title: "Layout/Split",
  component: Split,
  tags: ["autodocs"],
  args: { fixed: "start", paneSize: "m", divider: true },
  argTypes: {
    fixed: { control: "inline-radio", options: ["start", "end", "none"] },
    paneSize: { control: "inline-radio", options: ["s", "m", "l"] },
  },
  render: (args) => ({
    components: { Split },
    setup: () => ({ args }),
    template: `
      <Split v-bind="args" style="min-height: 12rem; background: var(--color-surface)">
        <template #start><div class="type-body" style="padding: var(--space-4)">Parts list</div></template>
        <template #end><div class="type-body" style="padding: var(--space-4)">Part record</div></template>
      </Split>`,
  }),
} satisfies Meta<typeof Split>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Fixed start, 320, with a line: list and record. */
export const FixedStart: Story = {};

/** Content with an inspector on the right. */
export const FixedEnd: Story = { args: { fixed: "end", paneSize: "s" } };

/** Two equal panes: compare, before and after. */
export const Halves: Story = { args: { fixed: "none", divider: false } };

/** Below 720 px of its container the panes stack. */
export const Narrow: Story = {
  render: (args) => ({
    components: { Split },
    setup: () => ({ args }),
    template: `
      <div style="max-width: 40rem">
        <Split v-bind="args" start-label="Parts" end-label="Part" style="background: var(--color-surface)">
          <template #start><div class="type-body" style="padding: var(--space-4)">Parts list</div></template>
          <template #end><div class="type-body" style="padding: var(--space-4)">Part record</div></template>
        </Split>
      </div>`,
  }),
};
