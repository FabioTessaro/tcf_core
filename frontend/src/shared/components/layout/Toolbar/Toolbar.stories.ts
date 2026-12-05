import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { Button } from "@shared/components/primitives";

import Toolbar from "./Toolbar.vue";

const meta = {
  title: "Layout/Toolbar",
  component: Toolbar,
  tags: ["autodocs"],
  args: {
    label: "Viewer tools",
    subtle: false,
    selected: 0,
    groups: [
      {
        label: "History",
        tools: [
          { label: "Undo", icon: "undo", shortcut: ["mod", "z"] },
          { label: "Redo", icon: "redo", shortcut: ["mod", "shift", "z"] },
        ],
      },
      {
        label: "View",
        exclusive: true,
        tools: [
          { label: "Wireframe", icon: "view_list", pressed: false },
          { label: "Shaded", icon: "table_view", pressed: true },
        ],
      },
      {
        label: "Zoom",
        tools: [
          { label: "Zoom in", icon: "zoom_in" },
          { label: "Zoom out", icon: "zoom_out" },
          {
            label: "Measure",
            icon: "label",
            showLabel: true,
            disabled: true,
            disabledReason: "Select a face first.",
          },
        ],
      },
    ],
  },
} satisfies Meta<typeof Toolbar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One tab stop, arrows move; tools that don't fit fold into More. */
export const Default: Story = {
  render: (args) => ({
    components: { Toolbar, Button },
    setup: () => ({ args }),
    template: `
      <Toolbar v-bind="args">
        <template #end><Button label="Share" icon="public" fill="text" /></template>
      </Toolbar>`,
  }),
};

/** With a selection: the contextual bar replaces it and the count is announced. */
export const Contextual: Story = {
  args: { selected: 3 },
  render: (args) => ({
    components: { Toolbar, Button },
    setup: () => ({ args }),
    template: `
      <Toolbar v-bind="args">
        <template #contextual>
          <Button label="Export" icon="download" fill="text" />
          <Button label="Delete" icon="delete" fill="text" severity="danger" />
        </template>
      </Toolbar>`,
  }),
};
