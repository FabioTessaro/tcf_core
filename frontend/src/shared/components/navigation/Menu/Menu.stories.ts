import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { Button } from "@shared/components/primitives";

import type { MenuItem } from "./Menu.types";
import Menu from "./Menu.vue";

const items: MenuItem[] = [
  { label: "Open", icon: "open_in_new", shortcut: ["mod", "O"] },
  { label: "Duplicate", description: "Copies the part with a new number." },
  {
    label: "Export",
    icon: "download",
    items: [{ label: "PDF" }, { label: "STEP" }, { label: "STL" }],
  },
  { kind: "separator" },
  {
    kind: "group",
    label: "View",
    items: [
      { kind: "checkbox", label: "Show grid", checked: true },
      { kind: "radio", label: "Compact", checked: true },
      { kind: "radio", label: "Comfortable", checked: false },
    ],
  },
  { label: "Archive", disabled: true, disabledReason: "Released parts can't be archived." },
  { label: "Delete", icon: "delete", danger: true },
];

const meta = {
  title: "Navigation/Menu",
  component: Menu,
  tags: ["autodocs"],
  args: { items, label: "Part actions", placement: "bottom-start", inline: false, filter: "auto" },
} satisfies Meta<typeof Menu>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A popup of actions: ↓ on the trigger opens on the first row, letters jump,
 * → opens a submenu (or hover, with intent), Escape closes one tier. Phones:
 * a sheet with drill-down.
 */
export const Popup: Story = {
  render: (args) => ({
    components: { Menu, Button },
    setup: () => ({ args }),
    template: `
      <Menu v-bind="args">
        <template #trigger="{ props }"><Button v-bind="props" label="Actions" icon="more_horiz" /></template>
      </Menu>`,
  }),
};

/** Over ten rows it gets a filter. */
export const Filtered: Story = {
  args: {
    items: Array.from({ length: 16 }, (_, i) => ({ label: `Operation ${(i + 1) * 10}` })),
    label: "Operations",
  },
  render: Popup.render,
};

/** Inline in a page: one tab stop, expandable groups. */
export const Inline: Story = {
  args: {
    inline: true,
    label: "Systems",
    items: [
      {
        kind: "group",
        label: "Inlet",
        expandable: true,
        open: true,
        items: [{ label: "Plenum", current: true }, { label: "Throttle" }],
      },
      {
        kind: "group",
        label: "Exhaust",
        expandable: true,
        items: [{ label: "Manifold" }, { label: "Silencer" }],
      },
    ],
  },
  render: (args) => ({
    components: { Menu },
    setup: () => ({ args }),
    template: `<div style="max-width: 16rem"><Menu v-bind="args" /></div>`,
  }),
};
