import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { FormField } from "../FormField";
import { InputText } from "../InputText";

import FieldSet from "./FieldSet.vue";

const meta = {
  title: "Forms/FieldSet",
  component: FieldSet,
  tags: ["autodocs"],
  args: {
    legend: "Heat treatment",
    description: "Applied after printing, before machining.",
    variant: "boxed",
    collapsible: false,
    collapsed: false,
    switchable: false,
    disabled: false,
  },
  argTypes: { variant: { control: "inline-radio", options: ["boxed", "subtle", "filled"] } },
} satisfies Meta<typeof FieldSet>;

export default meta;
type Story = StoryObj<typeof meta>;

const fields = `
  <FormField label="Alloy"><InputText model-value="AlSi10Mg" /></FormField>
  <FormField label="Temperature (°C)"><InputText model-value="530" /></FormField>
  <FormField label="Time (h)"><InputText model-value="6" /></FormField>`;

/** Groups related fields under a legend. */
export const Default: Story = {
  render: (args) => ({
    components: { FieldSet, FormField, InputText },
    setup: () => ({ args }),
    template: `<FieldSet v-bind="args">${fields}</FieldSet>`,
  }),
};

/** A switch in the legend turns the whole group on and off. */
export const Switchable: Story = {
  args: { switchable: true },
  render: (args) => ({
    components: { FieldSet, FormField, InputText },
    setup: () => ({ args, enabled: ref(true) }),
    template: `<FieldSet v-bind="args" v-model:enabled="enabled">${fields}</FieldSet>`,
  }),
};

export const Collapsible: Story = {
  args: { collapsible: true, variant: "subtle" },
  render: Default.render,
};

export const WithError: Story = {
  args: { error: "Temperature and time don't match the alloy." },
  render: Default.render,
};
