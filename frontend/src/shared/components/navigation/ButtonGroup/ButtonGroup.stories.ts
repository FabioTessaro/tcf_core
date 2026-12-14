import type { Meta, StoryObj } from "@storybook/vue3-vite";

import ButtonGroup from "./ButtonGroup.vue";

const meta = {
  title: "Navigation/ButtonGroup",
  component: ButtonGroup,
  tags: ["autodocs"],
  args: {
    label: "Part actions",
    variant: "outlined",
    size: "m",
    items: [
      { label: "Edit", icon: "edit" },
      { label: "Duplicate", icon: "add" },
      { label: "Export", icon: "download" },
      { label: "Share", icon: "public" },
      {
        label: "Archive",
        icon: "inventory_2",
        disabled: true,
        disabledReason: "Released parts can't be archived.",
      },
    ],
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["outlined", "primary", "subtle", "contrast"] },
    size: { control: "inline-radio", options: ["s", "m", "l"] },
  },
} satisfies Meta<typeof ButtonGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One tab stop, arrows move; what doesn't fit (three on phones) folds into More. */
export const Default: Story = {};

export const Primary: Story = { args: { variant: "primary" } };

/** At most three, then More. */
export const Max: Story = { args: { max: 3 } };

export const IconOnly: Story = {
  args: {
    variant: "subtle",
    items: [
      { label: "Zoom in", icon: "zoom_in", iconOnly: true },
      { label: "Zoom out", icon: "zoom_out", iconOnly: true },
      { label: "Fit", icon: "unfold_more", iconOnly: true },
    ],
  },
};
