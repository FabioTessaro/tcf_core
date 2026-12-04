import type { Meta, StoryObj } from "@storybook/vue3-vite";

import Container from "./Container.vue";

const meta = {
  title: "Layout/Container",
  component: Container,
  tags: ["autodocs"],
  args: { size: "l", flushTop: false },
  argTypes: { size: { control: "inline-radio", options: ["s", "m", "l", "full"] } },
  parameters: { layout: "fullscreen" },
  render: (args) => ({
    components: { Container },
    setup: () => ({ args }),
    template: `
      <div style="background: var(--color-surface-2); min-height: 12rem">
        <Container v-bind="args">
          <div style="padding: var(--space-3); background: var(--color-accent-subtle); border: var(--line-hair) solid var(--color-accent)" class="type-body">Margins 16 · 24 · 32 · 64 by the region's width; this box is the content width.</div>
        </Container>
      </div>`,
  }),
} satisfies Meta<typeof Container>;

export default meta;
type Story = StoryObj<typeof meta>;

/** L · 1440, the default. Change the viewport to see the margins step. */
export const Large: Story = {};

/** S · 720: settings and forms. */
export const Small: Story = { args: { size: "s" } };

/** M · 1080: records. */
export const Medium: Story = { args: { size: "m" } };

/** Full: viewers, canvases, maps. */
export const Full: Story = { args: { size: "full" } };

/** Measured inside the shell: next to a 240 px side bar the margins follow the region, not the window. */
export const InsideTheShell: Story = {
  render: () => ({
    components: { Container },
    template: `
      <div style="display: flex; min-height: 12rem">
        <nav aria-label="Sections" style="flex: none; width: var(--width-sidebar); background: var(--color-surface)"></nav>
        <main style="flex: 1; min-width: 0; background: var(--color-surface-2)">
          <Container><div style="padding: var(--space-3); background: var(--color-accent-subtle); border: var(--line-hair) solid var(--color-accent)" class="type-body">Content</div></Container>
        </main>
      </div>`,
  }),
};
