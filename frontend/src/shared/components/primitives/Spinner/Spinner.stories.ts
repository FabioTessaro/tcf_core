import type { Meta, StoryObj } from "@storybook/vue3-vite";

import Spinner from "./Spinner.vue";

const meta = {
  title: "Primitives/Spinner",
  component: Spinner,
  tags: ["autodocs"],
  args: { size: "m", tone: "accent", immediate: true, decorative: false },
  argTypes: {
    size: { control: "inline-radio", options: ["s", "m", "l"] },
    tone: { control: "inline-radio", options: ["accent", "current"] },
  },
} satisfies Meta<typeof Spinner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** As used: appears only after 300 ms (reload the story to see the delay). */
export const Delayed: Story = { args: { immediate: false, label: "Loading test results" } };

/** 16 in buttons and fields, 24 in panels, 40 in empty regions. */
export const Sizes: Story = {
  render: () => ({
    components: { Spinner },
    template: `
      <div style="display: flex; gap: var(--space-6); align-items: center">
        <Spinner size="s" immediate /><Spinner size="m" immediate /><Spinner size="l" immediate />
      </div>`,
  }),
};

/** White on a filled control: the spinner takes the text colour. */
export const OnFill: Story = {
  render: () => ({
    components: { Spinner },
    template: `
      <span aria-busy="true" style="display: inline-flex; gap: var(--space-2); align-items: center; padding: var(--space-2) var(--space-4);
                   background: var(--color-accent); color: var(--color-on-accent)" class="type-button">
        <Spinner size="s" tone="current" decorative immediate /> Saving
      </span>`,
  }),
};
