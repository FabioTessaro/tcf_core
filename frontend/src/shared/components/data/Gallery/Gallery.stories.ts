import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { Button } from "@shared/components/primitives";
import { partPhotos } from "@tests/mocks/fixtures/media";

import Gallery from "./Gallery.vue";
import GalleryViewer from "./GalleryViewer.vue";

const photos = partPhotos(12);

const meta = {
  title: "Data/Gallery",
  component: Gallery,
  tags: ["autodocs"],
  args: { items: photos.slice(0, 8), label: "Part photos" },
  render: (args) => ({
    components: { Gallery },
    setup: () => ({ args }),
    template: `<div style="max-width: 48rem; padding: 12px"><Gallery v-bind="args" /></div>`,
  }),
} satisfies Meta<typeof Gallery>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Tiles crop to 1:1 from the centre; hover dims and shows zoom; a click opens the viewer. */
export const Default: Story = {};

/** The title and a muted line under each tile. */
export const Captions: Story = { args: { captions: true, ratio: "4:3" } };

/** Rows keep one height; widths follow the image. */
export const MixedRatios: Story = { args: { items: partPhotos(12, true), ratio: "mixed" } };

/** The checkbox selects, a click still opens; the bar holds the actions. */
export const Selection: Story = {
  render: () => ({
    components: { Gallery, Button },
    setup: () => ({ photos: photos.slice(0, 8), selection: ref([1, 2]), selecting: ref(false) }),
    template: `<div style="max-width: 48rem; padding: 12px">
      <Gallery v-model:selection="selection" v-model:selecting="selecting" :items="photos" label="Part photos" selectable>
        <template #actions>
          <Button label="Download" icon="download" icon-only fill="outlined" size="s" />
          <Button label="Delete" icon="delete" icon-only fill="text" severity="danger" size="s" />
        </template>
      </Gallery>
      <Button v-if="!selecting" style="margin-top: 8px" label="Select" fill="outlined" size="s" @click="selecting = true" />
    </div>`,
  }),
};

/** Phones: three columns, 4 apart; long-press starts selection. */
export const Phone: Story = {
  globals: { viewport: { value: "phone", isRotated: false } },
  args: { items: photos, selectable: true },
};

/** The viewer on its own: count, title, zoom, download, close; the strip below. */
export const Viewer: Story = {
  render: () => ({
    components: { GalleryViewer, Button },
    setup: () => ({ photos, open: ref(true), index: ref(2) }),
    template: `<div style="padding: 12px">
      <Button label="Open the viewer" @click="open = true" />
      <GalleryViewer v-model:open="open" v-model:index="index" :items="photos" />
    </div>`,
  }),
};

/** Phones: full screen; swipe sideways, pinch to zoom, swipe down to close. */
export const ViewerPhone: Story = {
  ...Viewer,
  globals: { viewport: { value: "phone", isRotated: false } },
};
