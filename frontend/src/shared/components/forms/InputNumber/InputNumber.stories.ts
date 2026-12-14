import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { FormField } from "../FormField";

import InputNumber from "./InputNumber.vue";

const meta = {
  title: "Forms/InputNumber",
  component: InputNumber,
  tags: ["autodocs"],
  args: {
    ariaLabel: "Wall thickness",
    suffix: "mm",
    step: 0.1,
    min: 0,
    max: 10,
    stepper: "stacked",
  },
  argTypes: {
    stepper: { control: "inline-radio", options: ["none", "stacked", "side", "vertical"] },
  },
  render: (args) => ({
    components: { InputNumber },
    setup: () => ({ args, value: ref<number | null>(2.4) }),
    template: `<div style="max-width: 16rem"><InputNumber v-bind="args" v-model="value" /></div>`,
  }),
} satisfies Meta<typeof InputNumber>;

export default meta;
type Story = StoryObj<typeof meta>;

/** ↑ ↓ by a step, Shift × 10, Home / End to the limits; formatted on blur. */
export const Default: Story = {};

/** Steppers: inside the box, either side, or above and below. */
export const Steppers: Story = {
  render: () => ({
    components: { InputNumber, FormField },
    setup: () => ({ a: ref(4), b: ref(4), c: ref(4), d: ref(250) }),
    template: `
      <div style="display: flex; gap: var(--space-6); align-items: end">
        <FormField label="Stacked"><InputNumber v-model="a" stepper="stacked" :min="0" :max="10" /></FormField>
        <FormField label="Side"><InputNumber v-model="b" stepper="side" :min="0" :max="10" /></FormField>
        <FormField label="Vertical"><InputNumber v-model="c" stepper="vertical" :min="0" :max="10" /></FormField>
        <FormField label="Vertical, suffix"><InputNumber v-model="d" stepper="vertical" suffix="kg" :min="0" :max="1000" /></FormField>
      </div>`,
  }),
};

/** A currency, in the user's locale; out-of-range values are flagged, never clamped. */
export const Currency: Story = {
  render: () => ({
    components: { InputNumber, FormField },
    setup: () => ({ value: ref(1240.5) }),
    template: `
      <div style="max-width: 16rem">
        <FormField label="Unit price"><InputNumber v-model="value" currency="EUR" :min-fraction-digits="2" :max="1000" /></FormField>
      </div>`,
  }),
};
