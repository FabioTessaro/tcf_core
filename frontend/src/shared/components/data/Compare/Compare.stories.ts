import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { placeholder } from "@tests/mocks/fixtures/media";

import Compare from "./Compare.vue";

const meta = {
  title: "Data/Compare",
  component: Compare,
  tags: ["autodocs"],
  args: {
    before: { src: placeholder(3, 1600, 900), alt: "Inlet plenum, Rev B", label: "Rev B" },
    after: { src: placeholder(0, 1600, 900), alt: "Inlet plenum, Rev C", label: "Rev C" },
  },
  render: (args) => ({
    components: { Compare },
    setup: () => ({ args }),
    template: `<div style="max-width: 40rem; padding: 12px"><Compare v-bind="args" /></div>`,
  }),
} satisfies Meta<typeof Compare>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Drag the handle or the divider, or use ← →; a label shows its side in full. */
export const Default: Story = {};

/** The split runs across. */
export const Vertical: Story = { args: { orientation: "vertical", ratio: "4 / 3" } };

/** Zoom and pan stay in sync. */
export const SideBySide: Story = { args: { mode: "side", ratio: "4 / 3" } };

/** A slider blends the two images. */
export const Fade: Story = { args: { mode: "fade" } };

/** Phones: drag anywhere on the image; the handle grows to 44. */
export const Phone: Story = { globals: { viewport: { value: "phone", isRotated: false } } };
