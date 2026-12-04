import type { Meta, StoryObj } from "@storybook/vue3-vite";

import SkeletonShape from "./SkeletonShape.vue";

const meta = {
  title: "Feedback/SkeletonShape",
  component: SkeletonShape,
  tags: ["autodocs"],
  args: { shape: "line", width: "60%" },
  argTypes: { shape: { control: "inline-radio", options: ["line", "title", "block", "square"] } },
} satisfies Meta<typeof SkeletonShape>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Lines 8, titles 10, blocks and tiles at the content's size; square, never rounded. */
export const Shapes: Story = {
  render: () => ({
    components: { SkeletonShape },
    template: `
      <div style="display: grid; gap: var(--space-3); max-width: 24rem">
        <SkeletonShape shape="title" width="50%" />
        <SkeletonShape />
        <SkeletonShape width="80%" />
        <div style="display: flex; gap: var(--space-3); align-items: center">
          <SkeletonShape shape="square" /> <SkeletonShape width="40%" />
        </div>
        <SkeletonShape shape="block" height="6rem" />
      </div>`,
  }),
};

/** On viewers and other dark surfaces, whatever the theme. */
export const OnDark: Story = {
  render: () => ({
    components: { SkeletonShape },
    template: `
      <div style="display: grid; gap: var(--space-3); max-width: 24rem; padding: var(--space-5); background: #161718">
        <SkeletonShape on-dark shape="title" width="50%" />
        <SkeletonShape on-dark />
        <SkeletonShape on-dark shape="block" height="6rem" />
      </div>`,
  }),
};
