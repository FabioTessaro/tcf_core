import type { Meta, StoryObj } from "@storybook/vue3-vite";

import BlockUI from "./BlockUI.vue";

const meta = {
  title: "Feedback/BlockUI",
  component: BlockUI,
  tags: ["autodocs"],
  args: { blocked: true, message: "Saving test results…", locked: false, scope: "region" },
  argTypes: { scope: { control: "inline-radio", options: ["region", "page"] } },
} satisfies Meta<typeof BlockUI>;

export default meta;
type Story = StoryObj<typeof meta>;

const form = `
  <div style="display: grid; gap: var(--space-3); padding: var(--space-5); background: var(--color-surface); border: var(--line-hair) solid var(--color-line)">
    <label class="type-field-label" for="mass">Mass · kg</label>
    <input id="mass" class="type-input" value="1.24" />
    <label class="type-field-label" for="material">Material</label>
    <input id="material" class="type-input" value="AlSi10Mg" />
  </div>`;

/** Toggle "blocked": the region is inert at once; the wash shows after 200 ms. */
export const Saving: Story = {
  render: (args) => ({
    components: { BlockUI },
    setup: () => ({ args }),
    template: `<div style="max-width: 28rem"><BlockUI v-bind="args">${form}</BlockUI></div>`,
  }),
};

/** Waiting on a person: no spinner, the card names who holds the lock. */
export const Locked: Story = {
  ...Saving,
  args: { blocked: true, locked: true, message: "Anna Weber is editing this record" },
};
