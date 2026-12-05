import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { Button } from "@shared/components/primitives";

import TieredMenu from "./TieredMenu.vue";

const meta = {
  title: "Navigation/TieredMenu",
  component: TieredMenu,
  tags: ["autodocs"],
  args: {
    label: "Insert",
    items: [
      {
        label: "Feature",
        items: [
          {
            label: "Hole",
            items: [{ label: "Simple" }, { label: "Counterbore" }, { label: "Tapped" }],
          },
          { label: "Fillet" },
          { label: "Chamfer" },
        ],
      },
      { label: "Annotation", items: [{ label: "Note" }, { label: "Dimension" }] },
      { label: "Reference", items: [{ label: "Plane" }, { label: "Axis" }, { label: "Point" }] },
    ],
  },
} satisfies Meta<typeof TieredMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Nested tiers beside each other (submenus 160–240 wide). */
export const Default: Story = {
  render: (args) => ({
    components: { TieredMenu, Button },
    setup: () => ({ args }),
    template: `
      <TieredMenu v-bind="args">
        <template #trigger="{ props }"><Button v-bind="props" label="Insert" icon="add" /></template>
      </TieredMenu>`,
  }),
};
