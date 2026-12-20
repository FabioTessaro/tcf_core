import type { Meta, StoryObj } from "@storybook/vue3-vite";

import SecretReveal from "./SecretReveal.vue";

const meta = {
  title: "Feedback/SecretReveal",
  component: SecretReveal,
  tags: ["autodocs"],
  args: {
    label: "API secret",
    value: "7f3c9a1e5b2d8c4f6a0e9b7d", // gitleaks:allow (a story's sample value)
    identifier: { label: "API key", value: "4e1a9c7b2f8d0e3" },
  },
  render: (args) => ({
    components: { SecretReveal },
    setup: () => ({ args }),
    template: `<div style="max-inline-size: 32rem"><SecretReveal v-bind="args" /></div>`,
  }),
} satisfies Meta<typeof SecretReveal>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A client's new key pair, after a rotation. */
export const Default: Story = {};

/** A secret alone. */
export const SecretOnly: Story = { args: { identifier: undefined } };
