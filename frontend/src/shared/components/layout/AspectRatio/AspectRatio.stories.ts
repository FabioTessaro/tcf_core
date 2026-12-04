import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { SkeletonShape } from "@shared/components/feedback";

import AspectRatio from "./AspectRatio.vue";

const drawing =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 120"><rect width="300" height="120" fill="#fff"/><rect x="20" y="20" width="260" height="80" fill="none" stroke="#2a2b2d" stroke-width="2"/><line x1="20" y1="110" x2="280" y2="110" stroke="#2450d6"/><text x="150" y="117" font-size="8" text-anchor="middle" fill="#2450d6">412 mm</text></svg>',
  );
const photo =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><rect width="400" height="260" fill="#5e6164"/><circle cx="200" cy="130" r="80" fill="#a7a9ac"/></svg>',
  );

const meta = {
  title: "Layout/AspectRatio",
  component: AspectRatio,
  tags: ["autodocs"],
  args: {
    ratio: "16:9",
    fit: "cover",
    src: photo,
    alt: "Plenum on the build plate",
    focus: "50% 50%",
  },
  argTypes: {
    ratio: { control: "inline-radio", options: ["1:1", "4:3", "3:2", "16:9"] },
    fit: { control: "inline-radio", options: ["cover", "contain"] },
  },
  render: (args) => ({
    components: { AspectRatio },
    setup: () => ({ args }),
    template: `<div style="max-width: 24rem"><AspectRatio v-bind="args" /></div>`,
  }),
} satisfies Meta<typeof AspectRatio>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Photos fill the frame; edges may crop. */
export const Cover: Story = {};

/** Drawings and scans: the whole image, panel colour around it. */
export const Contain: Story = {
  args: { fit: "contain", src: drawing, alt: "Drawing, side view", ratio: "4:3" },
};

/** The frame holds its size while loading: nothing jumps (the skeleton as shown until the image arrives). */
export const Loading: Story = {
  render: () => ({
    components: { AspectRatio, SkeletonShape },
    template: `<div style="max-width: 24rem"><AspectRatio ratio="16:9"><SkeletonShape shape="block" style="height: 100%" /></AspectRatio></div>`,
  }),
};

export const Ratios: Story = {
  render: () => ({
    components: { AspectRatio },
    setup: () => ({ photo, ratios: ["1:1", "4:3", "3:2", "16:9"] as const }),
    template: `
      <div style="display: grid; grid-template-columns: repeat(4, 10rem); gap: var(--space-4); align-items: start">
        <AspectRatio v-for="r in ratios" :key="r" :ratio="r" :src="photo" alt="" />
      </div>`,
  }),
};
