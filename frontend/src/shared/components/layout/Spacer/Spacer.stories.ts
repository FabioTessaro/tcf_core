import type { Meta, StoryObj } from "@storybook/vue3-vite";

import Spacer from "./Spacer.vue";

const block = (text: string) =>
  `<div style="padding: var(--space-3); background: var(--color-accent-subtle); border: var(--line-hair) solid var(--color-accent)" class="type-body">${text}</div>`;

const meta = { title: "Layout/Spacer", component: Spacer, tags: ["autodocs"] } satisfies Meta<
  typeof Spacer
>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Search and filters stay left; actions go right, primary last. */
export const Flexible: Story = {
  render: () => ({
    components: { Spacer },
    template: `<div style="display: flex; gap: var(--space-2)">${block("Search")}${block("Filters")}<Spacer />${block("Export")}${block("New part")}</div>`,
  }),
};

/** Buttons line up at the bottom of cards of different heights. */
export const InAColumn: Story = {
  render: () => ({
    components: { Spacer },
    template: `
      <div style="display: flex; gap: var(--space-4); align-items: stretch">
        <div v-for="lines in [1, 3]" :key="lines" style="display: flex; flex-direction: column; width: 12rem; padding: var(--space-4); background: var(--color-surface)">
          <p v-for="n in lines" :key="n" class="type-body" style="margin: 0">Line {{ n }}</p>
          <Spacer />
          <button type="button" class="type-button">Open</button>
        </div>
      </div>`,
  }),
};

/** One token between groups in a row that otherwise uses 8. */
export const Fixed: Story = {
  render: () => ({
    components: { Spacer },
    template: `<div style="display: flex; gap: var(--space-2)">${block("Bold")}${block("Italic")}<Spacer size="5" />${block("Link")}${block("Image")}</div>`,
  }),
};
