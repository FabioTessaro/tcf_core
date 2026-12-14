import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { FormField } from "../FormField";

import ColourPicker from "./ColourPicker.vue";

const swatches = [
  { value: "#1F4FBF", label: "Blue" },
  { value: "#0F8A6B", label: "Green" },
  { value: "#C2410C", label: "Orange" },
  { value: "#B91C1C", label: "Red" },
  { value: "#6D28D9", label: "Violet" },
  { value: "#475569", label: "Slate" },
];

const meta = {
  title: "Forms/ColourPicker",
  component: ColourPicker,
  tags: ["autodocs"],
  args: { ariaLabel: "Tag colour", swatches, display: "swatches" },
  argTypes: { display: { control: "inline-radio", options: ["swatches", "field", "compact"] } },
  render: (args) => ({
    components: { ColourPicker },
    setup: () => ({ args, value: ref("#1F4FBF") }),
    template: `<div style="max-width: 24rem; padding-bottom: 20rem"><ColourPicker v-bind="args" v-model="value" /></div>`,
  }),
} satisfies Meta<typeof ColourPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Presets first: a radio group of swatches. */
export const Swatches: Story = {};

/** With the free picker: area, hue, HEX or RGB. */
export const Custom: Story = { args: { custom: true, contrast: true } };

/** A field with the value, typed or picked in a popover, and the contrast on white. */
export const Field: Story = {
  render: () => ({
    components: { ColourPicker, FormField },
    setup: () => ({ value: ref("#C2410C"), swatches }),
    template: `
      <div style="max-width: 20rem; padding-bottom: 24rem">
        <FormField label="Series colour"><ColourPicker v-model="value" display="field" :swatches="swatches" custom contrast /></FormField>
      </div>`,
  }),
};

/** A compact swatch button, for toolbars. */
export const Compact: Story = { args: { display: "compact" } };
