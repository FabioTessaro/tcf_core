import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { Button } from "@shared/components/primitives";
import { partPhotos } from "@tests/mocks/fixtures/media";

import GalleryViewer from "./GalleryViewer.vue";

const photos = partPhotos(12);

const meta = {
  title: "Data/GalleryViewer",
  component: GalleryViewer,
  tags: ["autodocs"],
  args: { items: photos, open: true, index: 2 },
  render: (args) => ({
    components: { GalleryViewer, Button },
    setup: () => ({ args, open: ref(true), index: ref(args.index ?? 0) }),
    template: `<div style="padding: 12px">
      <Button label="Open the viewer" @click="open = true" />
      <GalleryViewer v-bind="args" v-model:open="open" v-model:index="index" />
    </div>`,
  }),
} satisfies Meta<typeof GalleryViewer>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Count, title, zoom, download, close; the strip below. */
export const Default: Story = {};

/** Phones: full screen; swipe sideways, pinch to zoom, swipe down to close. */
export const Phone: Story = { globals: { viewport: { value: "phone", isRotated: false } } };
