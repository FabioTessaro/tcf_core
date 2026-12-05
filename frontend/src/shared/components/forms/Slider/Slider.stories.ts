import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { FormField } from "../FormField";

import Slider from "./Slider.vue";

const meta = {
  title: "Forms/Slider",
  component: Slider,
  tags: ["autodocs"],
  args: { ariaLabel: "Opacity", min: 0, max: 100, step: 1, labels: true },
  argTypes: { orientation: { control: "inline-radio", options: ["horizontal", "vertical"] } },
  render: (args) => ({
    components: { Slider },
    setup: () => ({ args, value: ref(40) }),
    template: `<div style="max-width: 24rem; padding-block: var(--space-6)"><Slider v-bind="args" v-model="value" /></div>`,
  }),
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Click the track to jump, drag with the bubble; arrows nudge, Shift by ten. */
export const Default: Story = { args: { format: (value: number) => `${value} %` } };

/** Two thumbs that cannot cross. */
export const Range: Story = {
  render: () => ({
    components: { Slider, FormField },
    setup: () => ({
      value: ref<[number, number]>([2, 7.5]),
      format: (value: number) => `${value} bar`,
    }),
    template: `
      <div style="max-width: 24rem; padding-block: var(--space-6)">
        <FormField label="Pressure"><Slider v-model="value" :min="0" :max="10" :step="0.5" labels :format="format" /></FormField>
      </div>`,
  }),
};

/** Ticks on each step. */
export const Ticks: Story = { args: { min: 0, max: 10, step: 1, ticks: true } };

export const Vertical: Story = { args: { orientation: "vertical" } };
