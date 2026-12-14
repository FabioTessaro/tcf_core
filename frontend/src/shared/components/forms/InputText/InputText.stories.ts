import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { FormField } from "../FormField";

import InputText from "./InputText.vue";

const meta = {
  title: "Forms/InputText",
  component: InputText,
  tags: ["autodocs"],
  args: { ariaLabel: "Part number", placeholder: "TCF-INL-0000", size: "m", variant: "boxed" },
  argTypes: {
    type: { control: "inline-radio", options: ["text", "email", "tel", "url", "search"] },
    size: { control: "inline-radio", options: ["s", "m", "l"] },
    variant: { control: "inline-radio", options: ["boxed", "subtle"] },
    status: { control: "inline-radio", options: [undefined, "success", "danger"] },
    keyFilter: {
      control: "select",
      options: [undefined, "integer", "decimal", "alpha", "alphanumeric", "hex"],
    },
  },
  render: (args) => ({
    components: { InputText },
    setup: () => ({ args, value: ref("") }),
    template: `<div style="max-width: 24rem"><InputText v-bind="args" v-model="value" /></div>`,
  }),
} satisfies Meta<typeof InputText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Search: the icon, a clear button, Escape clears. */
export const Search: Story = {
  args: { type: "search", icon: "search", clearable: true, placeholder: "Search parts" },
};

/** Prefix and suffix units, a code in mono with a width in characters. */
export const Adornments: Story = {
  render: () => ({
    components: { InputText, FormField },
    template: `
      <div style="display: grid; gap: var(--space-4); max-width: 24rem">
        <FormField label="Price"><InputText prefix="€" suffix="/kg" align="end" /></FormField>
        <FormField label="Serial"><InputText mono :chars="12" :maxlength="12" counter /></FormField>
        <FormField label="Checking"><InputText loading model-value="TCF-INL-0420" /></FormField>
        <FormField label="Verified"><InputText status="success" model-value="IT01234567890" /></FormField>
      </div>`,
  }),
};

/** A key filter drops what does not fit and says why after a few tries (05.13). */
export const KeyFilter: Story = {
  render: () => ({
    components: { InputText, FormField },
    setup: () => ({ value: ref("") }),
    template: `
      <div style="max-width: 24rem">
        <FormField label="Quantity" helper="Whole numbers"><InputText v-model="value" key-filter="integer" /></FormField>
      </div>`,
  }),
};
