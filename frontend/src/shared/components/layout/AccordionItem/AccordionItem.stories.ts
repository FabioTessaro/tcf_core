import type { Meta, StoryObj } from "@storybook/vue3-vite";

import Accordion from "../Accordion/Accordion.vue";

import AccordionItem from "./AccordionItem.vue";

const meta = {
  title: "Layout/Accordion/AccordionItem",
  component: AccordionItem,
  tags: ["autodocs"],
  args: {
    value: "geometry",
    title: "Geometry",
    icon: "draft",
    meta: "4 fields",
    errors: 0,
    disabled: false,
  },
} satisfies Meta<typeof AccordionItem>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One item: always inside an Accordion, which owns the open state. */
export const Default: Story = {
  render: (args) => ({
    components: { Accordion, AccordionItem },
    setup: () => ({ args }),
    template: `
      <Accordion :model-value="['geometry']">
        <AccordionItem v-bind="args"><p class="type-body">Envelope 220 × 140 × 96 mm.</p></AccordionItem>
      </Accordion>`,
  }),
};
