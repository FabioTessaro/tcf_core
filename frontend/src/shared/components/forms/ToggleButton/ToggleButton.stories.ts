import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import ToggleButton from "./ToggleButton.vue";

const meta = {
  title: "Forms/ToggleButton",
  component: ToggleButton,
  tags: ["autodocs"],
  args: { label: "Show dimensions", icon: "straighten", size: "m" },
  argTypes: { size: { control: "inline-radio", options: ["s", "m", "l"] } },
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
