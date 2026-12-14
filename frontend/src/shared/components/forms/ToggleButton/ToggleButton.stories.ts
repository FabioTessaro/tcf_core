import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import ToggleButton from "./ToggleButton.vue";

const meta = {
  title: "Forms/ToggleButton",
  component: ToggleButton,
  tags: ["autodocs"],
  args: { label: "Show dimensions", icon: "straighten", size: "m" },
  argTypes: {
    size: { control: "inline-radio", options: ["s", "m", "l"] },
    variant: { control: "inline-radio", options: ["outlined", "subtle"] },
  },
  render: (args) => ({
    components: { ToggleButton },
    setup: () => ({ args, value: ref(false) }),
    template: `<ToggleButton v-bind="args" v-model="value" />`,
  }),
} satisfies Meta<typeof ToggleButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Stays pressed (aria-pressed). */
export const Default: Story = {};

/** The label says the state instead. */
export const SwapLabel: Story = {
  args: { label: "Follow", onLabel: "Following", icon: "notifications" },
};

/** Icon only: the label becomes its name and tooltip. */
export const IconOnly: Story = {
  args: { iconOnly: true, label: "Pin to the top", icon: "push_pin" },
};

/** Subtle: no line or fill until hovered; on, the accent (toolbars). */
export const Subtle: Story = {
  render: () => ({
    components: { ToggleButton },
    setup: () => ({ bold: ref(true), italic: ref(false), grid: ref(false) }),
    template: `
      <div style="display: flex; gap: var(--space-1)">
        <ToggleButton v-model="bold" variant="subtle" icon-only label="Bold" icon="format_bold" />
        <ToggleButton v-model="italic" variant="subtle" icon-only label="Italic" icon="format_italic" />
        <ToggleButton v-model="grid" variant="subtle" label="Show grid" icon="grid_on" />
      </div>`,
  }),
};
