import type { Meta, StoryObj } from "@storybook/vue3-vite";

import Icon from "./Icon.vue";

const meta = {
  title: "Primitives/Icon",
  component: Icon,
  tags: ["autodocs"],
  args: { name: "home", size: "l", filled: false },
  argTypes: {
    size: { control: "inline-radio", options: ["xs", "s", "m", "l", "xl", "2xl", "3xl"] },
  },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Filled: Story = { args: { filled: true } };

/** With a label the icon is an image with an accessible name; without, decorative. */
export const Labelled: Story = { args: { name: "warning", label: "Near limit" } };

/** The optical size and the weight follow the size: 400 up to 16 px, 200 from 32 px. */
export const Sizes: Story = {
  render: (args) => ({
    components: { Icon },
    setup: () => ({ args, sizes: ["xs", "s", "m", "l", "xl", "2xl", "3xl"] as const }),
    template: `
      <div style="display: flex; gap: var(--space-5); align-items: end">
        <figure v-for="size in sizes" :key="size" style="display: grid; gap: var(--space-2); justify-items: center">
          <Icon v-bind="args" :size="size" />
          <figcaption class="type-caption">{{ size }}</figcaption>
        </figure>
      </div>`,
  }),
};

/** Outline at rest, filled when active. */
export const OutlineAndFilled: Story = {
  render: () => ({
    components: { Icon },
    setup: () => ({ names: ["home", "folder", "notifications", "settings"] as const }),
    template: `
      <div style="display: grid; grid-template-columns: repeat(4, max-content); gap: var(--space-4) var(--space-6)">
        <Icon v-for="name in names" :key="name" :name="name" />
        <Icon v-for="name in names" :key="name + '-filled'" :name="name" filled />
      </div>`,
  }),
};

/** Status icons are always filled and coloured. */
export const Status: Story = {
  render: () => ({
    components: { Icon },
    template: `
      <div class="type-body" style="display: grid; gap: var(--space-3)">
        <span style="color: var(--color-success)"><Icon name="check_circle" filled /> Passed</span>
        <span style="color: var(--color-warning)"><Icon name="warning" filled /> Near limit</span>
        <span style="color: var(--color-danger)"><Icon name="error" filled /> Failed</span>
        <span style="color: var(--color-info)"><Icon name="info" filled /> Note</span>
      </div>`,
  }),
};
