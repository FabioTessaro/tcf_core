import type { Meta, StoryObj } from "@storybook/vue3-vite";

import Logo from "./Logo.vue";

const meta = {
  title: "Primitives/Logo",
  component: Logo,
  tags: ["autodocs"],
  args: { variant: "lockup", on: "auto", decorative: false },
  argTypes: {
    variant: { control: "inline-radio", options: ["lockup", "wordmark", "symbol"] },
    on: { control: "inline-radio", options: ["auto", "light", "dark"] },
  },
} satisfies Meta<typeof Logo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Follows the theme (toolbar). */
export const Default: Story = {};

export const Wordmark: Story = { args: { variant: "wordmark" } };

export const SymbolAlone: Story = { args: { variant: "symbol" } };

/** Every mark on both backgrounds, whatever the theme (the two page colours, fixed). */
export const AllMarks: Story = {
  render: () => ({
    components: { Logo },
    setup: () => ({ variants: ["lockup", "wordmark", "symbol"] as const }),
    template: `
      <div style="display: grid; grid-template-columns: 1fr 1fr; --logo-height: var(--space-7)">
        <div v-for="on in ['light', 'dark']" :key="on"
          :style="{ display: 'grid', gap: 'var(--space-6)', padding: 'var(--space-6)',
                    background: on === 'light' ? '#f1f2f2' : '#161718' }">
          <Logo v-for="variant in variants" :key="variant" :variant="variant" :on="on" />
        </div>
      </div>`,
  }),
};
