import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import Card from "../Card/Card.vue";

import CardGrid from "./CardGrid.vue";

const meta = {
  title: "Data/CardGrid",
  component: CardGrid,
  tags: ["autodocs"],
  args: { label: "Parts", select: "checkbox" },
  argTypes: {
    select: { control: "inline-radio", options: [undefined, "checkbox", "radio", "tab"] },
  },
} satisfies Meta<typeof CardGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Selectable cards: the count is announced, Escape clears; a long-press starts selecting on touch. */
export const Selectable: Story = {
  render: (args) => ({
    components: { CardGrid, Card },
    setup: () => ({ args, value: ref<string[]>([]) }),
    template: `
      <CardGrid v-bind="args" v-model="value">
        <Card v-for="n in 6" :key="n" :value="'p' + n" :title="'TCF-INL-04' + (20 + n)" eyebrow="Plenum">
          <p class="type-body-s">Rev C · AlSi10Mg</p>
        </Card>
      </CardGrid>`,
  }),
};

/** One choice, as radio cards. */
export const Radio: Story = {
  args: { select: "radio", label: "Material" },
  render: (args) => ({
    components: { CardGrid, Card },
    setup: () => ({ args, value: ref("alsi") }),
    template: `
      <CardGrid v-bind="args" v-model="value">
        <Card value="alsi" title="AlSi10Mg" eyebrow="Aluminium"><p class="type-body-s">Light, good thermal.</p></Card>
        <Card value="ti" title="Ti6Al4V" eyebrow="Titanium"><p class="type-body-s">Strong, expensive.</p></Card>
        <Card value="in" title="IN718" eyebrow="Nickel"><p class="type-body-s">Heat resistant.</p></Card>
      </CardGrid>`,
  }),
};
