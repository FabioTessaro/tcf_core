import type { Meta, StoryObj } from "@storybook/vue3-vite";

import SpeedDial from "./SpeedDial.vue";
import type { SpeedDialItem } from "./SpeedDial.types";

const items: SpeedDialItem[] = [
  { key: "upload", label: "Upload file", icon: "upload_file" },
  { key: "photo", label: "Take photo", icon: "photo_camera" },
  { key: "note", label: "Add note", icon: "note_add" },
  { key: "link", label: "Add link", icon: "link", disabled: true, disabledReason: "Read only" },
];

const meta = {
  title: "Overlays/SpeedDial",
  component: SpeedDial,
  tags: ["autodocs"],
  args: { items, label: "Add", direction: "up", floating: false, hoverOpen: false },
  argTypes: {
    direction: { control: "inline-radio", options: ["auto", "up", "down", "left", "right"] },
  },
} satisfies Meta<typeof SpeedDial>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Click the trigger; arrows move along the line; Escape or outside closes. Disabled actions say why. */
export const Up: Story = {
  render: (args) => ({
    components: { SpeedDial },
    setup: () => ({ args }),
    template: `<div style="display: flex; align-items: flex-end; height: 18rem"><SpeedDial v-bind="args" /></div>`,
  }),
};

/** Each direction: the trigger stays put and the items grow out of it that way. */
export const Directions: Story = {
  render: (args) => ({
    components: { SpeedDial },
    setup: () => ({ args }),
    template: `
      <div style="display: grid; grid-template-columns: repeat(4, 16rem); height: 30rem; place-items: center">
        <SpeedDial v-bind="args" direction="up" label="Up" />
        <SpeedDial v-bind="args" direction="down" label="Down" />
        <SpeedDial v-bind="args" direction="left" label="Left" />
        <SpeedDial v-bind="args" direction="right" label="Right" />
      </div>`,
  }),
};

/** Along a toolbar, opening on hover after 200 ms. */
export const Toolbar: Story = {
  ...Up,
  render: (args) => ({
    components: { SpeedDial },
    setup: () => ({ args }),
    template: `<div style="display: flex; align-items: center; height: 6rem"><SpeedDial v-bind="args" direction="right" hover-open /></div>`,
  }),
};

/** Phones: floating bottom-right over a scrim, labels always visible; it hides while scrolling down. */
export const Phone: Story = {
  ...Up,
  globals: { viewport: { value: "phone", isRotated: false } },
  render: (args) => ({
    components: { SpeedDial },
    setup: () => ({ args }),
    template: `
      <div class="type-body">
        <p v-for="n in 40" :key="n" style="margin: 0; padding: var(--space-3) 0; border-bottom: var(--line-hair) solid var(--color-line)">TCF-INL-04{{ 10 + n }}</p>
        <SpeedDial v-bind="args" floating />
      </div>`,
  }),
};
