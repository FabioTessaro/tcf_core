import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { SkeletonShape } from "../SkeletonShape";
import Skeleton from "./Skeleton.vue";

const meta = {
  title: "Feedback/Skeleton",
  component: Skeleton,
  tags: ["autodocs"],
  args: { loading: true, slowAfter: 10_000 },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

const placeholder = `
  <div style="display: grid; gap: var(--space-3)">
    <SkeletonShape shape="title" width="40%" />
    <SkeletonShape />
    <SkeletonShape width="85%" />
    <SkeletonShape width="60%" />
  </div>`;

const content = `
  <div style="display: grid; gap: var(--space-2)">
    <h3 style="margin: 0">Tensile test · TCF-INL-0420</h3>
    <p class="type-body" style="margin: 0">Passed at 412.6 MPa, above the 380 MPa minimum. Elongation 9.2 %.</p>
  </div>`;

/** Toggle "loading" to see the content fade in; the shapes match its layout. */
export const Default: Story = {
  render: (args) => ({
    components: { Skeleton, SkeletonShape },
    setup: () => ({ args }),
    template: `
      <div style="max-width: 30rem">
        <Skeleton v-bind="args">
          <template #placeholder>${placeholder}</template>
          ${content}
        </Skeleton>
      </div>`,
  }),
};

/** After 10 s (here 2 s) a message replaces the shapes. */
export const Slow: Story = {
  ...Default,
  args: { loading: true, slowAfter: 2000 },
};
