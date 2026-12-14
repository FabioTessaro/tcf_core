import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { Tag } from "@shared/components/primitives";

import Inline from "./Inline.vue";

const block = (text: string) =>
  `<div style="padding: var(--space-3); background: var(--color-accent-subtle); border: var(--line-hair) solid var(--color-accent)" class="type-body">${text}</div>`;

const meta = {
  title: "Layout/Inline",
  component: Inline,
  tags: ["autodocs"],
  args: { gap: "2", align: "start", cross: "center", wrap: true, stackOnPhone: false },
  argTypes: {
    gap: { control: "inline-radio", options: ["1", "2", "3", "4"] },
    align: { control: "inline-radio", options: ["start", "end", "between", "center"] },
    cross: { control: "inline-radio", options: ["center", "baseline", "start", "end"] },
  },
  render: (args) => ({
    components: { Inline },
    setup: () => ({ args }),
    template: `<Inline v-bind="args">${["Search", "Filters", "Export"].map(block).join("")}</Inline>`,
  }),
} satisfies Meta<typeof Inline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Start: Story = {};

/** Dialog and form actions: primary last, on the right; full width on phones. */
export const End: Story = {
  render: () => ({
    components: { Inline },
    template: `
      <Inline align="end" stack-on-phone>
        <button type="button" class="type-button">Cancel</button>
        <button type="button" class="type-button">Release revision</button>
      </Inline>`,
  }),
};

export const Between: Story = {
  render: () => ({
    components: { Inline },
    template: `<Inline align="between"><h3 style="margin: 0">Owners</h3><button type="button" class="type-button">Add owner</button></Inline>`,
  }),
};

export const Center: Story = { args: { align: "center" } };

/** Wraps with the same gap across and down; a row of tags is a list. */
export const WrappingList: Story = {
  render: () => ({
    components: { Inline, Tag },
    setup: () => ({
      tags: [
        "AlSi10Mg",
        "Ti6Al4V",
        "Inconel 718",
        "316L",
        "Maraging steel",
        "CuCrZr",
        "Scalmalloy",
      ],
    }),
    template: `
      <Inline as="ul" style="max-width: 16rem">
        <li v-for="tag in tags" :key="tag"><Tag :label="tag" /></li>
      </Inline>`,
  }),
};

export const Gaps: Story = {
  render: () => ({
    components: { Inline },
    template: `
      <div style="display: grid; gap: var(--space-4)">
        <Inline v-for="gap in ['1', '2', '3', '4']" :key="gap" :gap="gap">${["A", "B", "C"].map(block).join("")}</Inline>
      </div>`,
  }),
};
