import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import AccordionItem from "../AccordionItem/AccordionItem.vue";

import Accordion from "./Accordion.vue";

const meta = {
  title: "Layout/Accordion",
  component: Accordion,
  tags: ["autodocs"],
  args: { multiple: true, variant: "boxed", indicator: "chevron", radio: false, headingLevel: 3 },
  argTypes: {
    variant: { control: "inline-radio", options: ["boxed", "subtle"] },
    indicator: { control: "inline-radio", options: ["chevron", "plus", "leading"] },
  },
} satisfies Meta<typeof Accordion>;

export default meta;
type Story = StoryObj<typeof meta>;

const items = `
  <AccordionItem value="geometry" title="Geometry" icon="draft" meta="4 fields">
    <p class="type-body">Envelope 220 × 140 × 96 mm, wall 2.4 mm.</p>
  </AccordionItem>
  <AccordionItem value="material" title="Material" icon="factory" :errors="2" description="Alloy and heat treatment">
    <p class="type-body">AlSi10Mg, T6.</p>
  </AccordionItem>
  <AccordionItem value="supply" title="Supply" icon="local_shipping" aside="2 suppliers">
    <p class="type-body">Lead time 6 weeks.</p>
  </AccordionItem>
  <AccordionItem value="archive" title="Archive" disabled>
    <p class="type-body">Not available for released parts.</p>
  </AccordionItem>`;

/** Sections that open independently; errors show as a count on the header. */
export const Default: Story = {
  render: (args) => ({
    components: { Accordion, AccordionItem },
    setup: () => ({ args, open: ref(["geometry"]) }),
    template: `<Accordion v-bind="args" v-model="open">${items}</Accordion>`,
  }),
};

/** One open at a time. */
export const Single: Story = {
  args: { multiple: false, variant: "subtle", indicator: "plus" },
  render: (args) => ({
    components: { Accordion, AccordionItem },
    setup: () => ({ args, open: ref("geometry") }),
    template: `<Accordion v-bind="args" v-model="open">${items}</Accordion>`,
  }),
};

/** Radio: a choice whose options reveal settings (one stop, arrows move). */
export const Radio: Story = {
  args: { radio: true, multiple: false, label: "Shipping" },
  render: (args) => ({
    components: { Accordion, AccordionItem },
    setup: () => ({ args, open: ref("standard") }),
    template: `
      <Accordion v-bind="args" v-model="open">
        <AccordionItem value="standard" title="Standard" aside="5–7 days"><p class="type-body">Ground freight.</p></AccordionItem>
        <AccordionItem value="express" title="Express" aside="2 days"><p class="type-body">Air freight, surcharge applies.</p></AccordionItem>
      </Accordion>`,
  }),
};
