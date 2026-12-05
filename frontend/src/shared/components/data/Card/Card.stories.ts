import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { Button } from "@shared/components/primitives";

import Card from "./Card.vue";

const meta = {
  title: "Data/Card",
  component: Card,
  tags: ["autodocs"],
  args: {
    title: "TCF-INL-0420",
    eyebrow: "Plenum, upper",
    variant: "outlined",
    headingLevel: 3,
    disabled: false,
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["outlined", "filled", "highlighted"] },
  },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Content, meta, actions and a footer. */
export const Default: Story = {
  render: (args) => ({
    components: { Card, Button },
    setup: () => ({ args }),
    template: `
      <div style="max-width: 20rem">
        <Card v-bind="args">
          <p class="type-body">AlSi10Mg · Rev C · Released</p>
          <template #meta>Updated 3 Dec</template>
          <template #actions><Button label="Open" fill="text" /></template>
        </Card>
      </div>`,
  }),
};

/** A link card: the whole card is the link (stretched); inner controls still work. */
export const Link: Story = { args: { to: "/parts/TCF-INL-0420" }, render: Default.render };

/** A stat card: a figure with its change. */
export const Stat: Story = {
  args: {
    title: undefined,
    eyebrow: undefined,
    stat: { label: "Open orders", value: 42, change: "+6 this week", trend: "up" },
  },
  render: (args) => ({
    components: { Card },
    setup: () => ({ args }),
    template: `<div style="max-width: 14rem"><Card v-bind="args" /></div>`,
  }),
};
