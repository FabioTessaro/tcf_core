import type { Meta, StoryObj } from "@storybook/vue3-vite";

import type { MegaMenuSection } from "./MegaMenu.types";
import MegaMenu from "./MegaMenu.vue";

const sections: MegaMenuSection[] = [
  {
    label: "Products",
    icon: "inventory_2",
    columns: [
      {
        heading: "Engines",
        links: [
          { label: "Turbines", to: "/turbines", description: "Gas and steam" },
          { label: "Pumps", to: "/pumps" },
          { label: "Compressors", to: "/compressors" },
        ],
      },
      {
        heading: "Parts",
        links: [
          { label: "Plenums", to: "/plenums" },
          { label: "Manifolds", to: "/manifolds" },
          { label: "Brackets", to: "/brackets" },
        ],
      },
      {
        heading: "Materials",
        links: [
          { label: "Aluminium", to: "/al" },
          { label: "Titanium", to: "/ti" },
          { label: "Nickel", to: "/ni" },
        ],
      },
    ],
  },
  {
    label: "Services",
    icon: "factory",
    columns: [
      {
        heading: "Production",
        links: [
          { label: "Printing", to: "/printing" },
          { label: "Machining", to: "/machining" },
        ],
      },
      {
        heading: "Support",
        links: [
          { label: "Repairs", to: "/repairs" },
          { label: "Training", to: "/training" },
        ],
      },
    ],
  },
  {
    label: "Company",
    icon: "group",
    columns: [
      {
        heading: "About",
        links: [
          { label: "Plants", to: "/plants" },
          { label: "Careers", to: "/careers" },
        ],
      },
    ],
  },
];

const meta = {
  title: "Navigation/MegaMenu",
  component: MegaMenu,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: { sections, label: "Main", orientation: "horizontal", width: "full", mobile: "accordion" },
  argTypes: {
    orientation: { control: "inline-radio", options: ["horizontal", "vertical"] },
    width: { control: "inline-radio", options: ["full", "content"] },
    mobile: { control: "inline-radio", options: ["accordion", "drill"] },
  },
} satisfies Meta<typeof MegaMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A disclosure, not a menu: buttons open panels of links; Tab goes through
 * them, Escape closes. Once one is open, pointing at another swaps it.
 */
export const Horizontal: Story = {
  render: (args) => ({
    components: { MegaMenu },
    setup: () => ({ args }),
    template: `
      <div style="border-bottom: var(--line-hair) solid var(--color-line); background: var(--color-surface)">
        <MegaMenu v-bind="args">
          <template #featured="{ section }">
            <p class="type-overline">Featured</p>
            <p class="type-body">New in {{ section.label }}: the IN718 plenum line.</p>
          </template>
        </MegaMenu>
      </div>
      <p class="type-body" style="padding: var(--space-4)">The page never dims.</p>`,
  }),
};

export const ContentWidth: Story = { args: { width: "content" }, render: Horizontal.render };

/** A category list; → opens the category's panel, ← goes back. */
export const Vertical: Story = {
  args: { orientation: "vertical" },
  render: (args) => ({
    components: { MegaMenu },
    setup: () => ({ args }),
    template: `<div style="padding: var(--space-4)"><MegaMenu v-bind="args" /></div>`,
  }),
};
