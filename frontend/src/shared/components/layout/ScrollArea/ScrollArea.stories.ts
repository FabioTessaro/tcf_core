import type { Meta, StoryObj } from "@storybook/vue3-vite";

import ScrollArea from "./ScrollArea.vue";

const meta = {
  title: "Layout/ScrollArea",
  component: ScrollArea,
  tags: ["autodocs"],
  args: { orientation: "vertical", label: "Revision history", maxHeight: "12rem" },
  argTypes: { orientation: { control: "inline-radio", options: ["vertical", "horizontal"] } },
} satisfies Meta<typeof ScrollArea>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Native thin scrollbars, with fades at the edges that hide more content (docs/adr/0003). */
export const Vertical: Story = {
  render: (args) => ({
    components: { ScrollArea },
    setup: () => ({ args }),
    template: `
      <ScrollArea v-bind="args" style="border: var(--line-hair) solid var(--color-line)">
        <p v-for="n in 20" :key="n" class="type-body" style="margin: 0; padding: var(--space-2) var(--space-3)">
          Rev {{ n }} · Changed the inlet radius
        </p>
      </ScrollArea>`,
  }),
};

/** Horizontal with snapping: a row of cards over a thin scrollbar. */
export const Horizontal: Story = {
  args: { orientation: "horizontal", snap: true, label: "Recent parts" },
  render: (args) => ({
    components: { ScrollArea },
    setup: () => ({ args }),
    template: `
      <ScrollArea v-bind="args" style="padding: var(--space-3); background: var(--color-surface)">
        <div style="display: flex; gap: var(--space-3)">
          <div v-for="n in 12" :key="n"
            style="flex: none; width: 10rem; height: 6rem; padding: var(--space-3); border: var(--line-hair) solid var(--color-line)"
            class="type-body-s">TCF-INL-04{{ 10 + n }}</div>
        </div>
      </ScrollArea>`,
  }),
};

/** Horizontal with arrow buttons at the edges instead (desktop). */
export const HorizontalArrows: Story = {
  ...Horizontal,
  args: { ...Horizontal.args, arrows: true },
};
