import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { Button } from "@shared/components/primitives";

import MenuBar from "./MenuBar.vue";

const meta = {
  title: "Navigation/MenuBar",
  component: MenuBar,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: {
    label: "Viewer",
    dark: false,
    menus: [
      {
        label: "File",
        items: [
          { label: "New", shortcut: ["mod", "n"] },
          { label: "Open…", shortcut: ["mod", "o"] },
          { kind: "separator" },
          { label: "Export", items: [{ label: "PDF" }, { label: "STEP" }] },
        ],
      },
      { label: "Edit", items: [{ label: "Undo", shortcut: ["mod", "z"] }, { label: "Redo" }] },
      {
        label: "View",
        items: [
          { kind: "checkbox", label: "Grid", checked: true },
          { kind: "checkbox", label: "Axes", checked: false },
        ],
      },
      { label: "Tools", items: [{ label: "Measure" }, { label: "Section" }] },
      { label: "Help", items: [{ label: "Shortcuts" }, { label: "About" }] },
    ],
  },
} satisfies Meta<typeof MenuBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Desktop menus: ← → move between triggers (and between open menus),
 * pointing at another trigger while one is open switches. What doesn't fit
 * folds into More; phones get a menu button and the drawer.
 */
export const Default: Story = {
  render: (args) => ({
    components: { MenuBar, Button },
    setup: () => ({ args }),
    template: `
      <MenuBar v-bind="args">
        <template #brand><strong class="type-body-strong">TCF Viewer</strong></template>
        <template #end><Button label="Share" icon="public" fill="text" /></template>
      </MenuBar>`,
  }),
};

export const Dark: Story = { args: { dark: true }, render: Default.render };
