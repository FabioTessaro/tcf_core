import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { Button } from "@shared/components/primitives";
import { partPhotos } from "@tests/mocks/fixtures/media";

import { Card } from "../Card";
import { GalleryViewer } from "../GalleryViewer";

import Carousel from "./Carousel.vue";

const photos = partPhotos(6);

const meta = {
  title: "Data/Carousel",
  component: Carousel,
  tags: ["autodocs"],
  args: { items: photos, label: "Part photos", position: true },
  render: (args) => ({
    components: { Carousel },
    setup: () => ({ args }),
    template: `<div style="max-width: 40rem; padding: 12px"><Carousel v-bind="args" /></div>`,
  }),
} satisfies Meta<typeof Carousel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 16:9, one slide, arrows on the image; the caption and "1 / 6" below. */
export const Default: Story = {};

/** From the first slide, previous goes to the last. */
export const Loop: Story = { args: { loop: true } };

/** A strip of thumbnails instead of the indicators. */
export const Thumbnails: Story = { args: { thumbnails: true, ratio: "4:3", position: false } };

/** The caption over the image. */
export const CaptionOver: Story = { args: { caption: "over", ratio: "4:3", position: false } };

/** Three in view: arrows move one item, outlined under the row. */
export const SeveralPerView: Story = { args: { perView: 3, ratio: "1:1", position: false } };

/** Decorative sets only: every 5 s, paused on hover and focus, one round. */
export const Autoplay: Story = { args: { autoplay: true, caption: "over", position: false } };

/** Phones: one slide with the next peeking; swipe, or tap an indicator. */
export const Phone: Story = {
  globals: { viewport: { value: "phone", isRotated: false } },
  args: { ratio: "4:3" },
};

/** Any card can be a slide; it keeps its own actions. */
export const CardsAsSlides: Story = {
  render: () => ({
    components: { Carousel, Card, Button },
    setup: () => ({
      items: [
        { id: "INL-0420", title: "Inlet plenum", text: "Rev C released for the 2027 car." },
        { id: "PRG-2027", title: "2027 Programme", text: "Power unit, aero and chassis." },
        { id: "EVO-HC", title: "Hypercar EVO", text: "Twelve parts in validation." },
        { id: "EXH-0412", title: "Exhaust manifold", text: "Inconel 718, printed in one piece." },
      ],
    }),
    template: `<div style="max-width: 48rem; padding: 12px">
      <Carousel :items="items" label="Programmes" ratio="auto" :per-view="2">
        <template #slide="{ item }">
          <Card :title="item.title" :eyebrow="item.id">
            {{ item.text }}
            <template #footer><Button :label="'Open ' + item.title" fill="outlined" size="s" /></template>
          </Card>
        </template>
      </Carousel>
    </div>`,
  }),
};

/** Tapping a slide opens it in the gallery's viewer. */
export const OpensTheViewer: Story = {
  render: () => ({
    components: { Carousel, GalleryViewer },
    setup: () => {
      const open = ref(false);
      const index = ref(0);
      return {
        photos,
        open,
        index,
        show: (at: number) => ((index.value = at), (open.value = true)),
      };
    },
    template: `<div style="max-width: 40rem; padding: 12px">
      <Carousel v-model="index" :items="photos" label="Part photos" openable position @open="show" />
      <GalleryViewer v-model:open="open" v-model:index="index" :items="photos" />
    </div>`,
  }),
};
