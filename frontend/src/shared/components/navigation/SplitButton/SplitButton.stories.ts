import type { Meta, StoryObj } from "@storybook/vue3-vite";

import SplitButton from "./SplitButton.vue";

const meta = {
  title: "Navigation/SplitButton",
  component: SplitButton,
  tags: ["autodocs"],
  args: {
    label: "Save",
    icon: "check",
    severity: "primary",
    fill: "solid",
    size: "m",
    slanted: false,
    disabled: false,
    loading: false,
    items: [{ label: "Save as draft" }, { label: "Save and close" }, { label: "Save as template" }],
  },
  argTypes: {
    severity: { control: "inline-radio", options: ["neutral", "primary", "danger", "success"] },
    fill: { control: "inline-radio", options: ["solid", "outlined", "text"] },
    size: { control: "inline-radio", options: ["s", "m", "l"] },
  },
} satisfies Meta<typeof SplitButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The main action, and a toggle with the alternatives (↓ opens it). */
export const Default: Story = {};

/** The cut moves to the toggle. */
export const Slanted: Story = { args: { slanted: true } };

/** The main action off, the alternatives available. */
export const MainDisabled: Story = {
  args: { mainDisabled: true, disabledReason: "Fix 2 errors first." },
};

export const Loading: Story = { args: { loading: true } };
