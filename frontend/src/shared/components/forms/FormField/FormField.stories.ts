import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { InputText } from "../InputText";

import FormField from "./FormField.vue";

const meta = {
  title: "Forms/FormField",
  component: FormField,
  tags: ["autodocs"],
  args: {
    label: "Part number",
    helper: "Format TCF-XXX-0000",
    labelPosition: "top",
    required: true,
    size: "m",
    variant: "boxed",
  },
  argTypes: {
    labelPosition: { control: "inline-radio", options: ["top", "side", "hidden", "float", "ifta"] },
    floatPlacement: { control: "inline-radio", options: ["border", "inside", "above"] },
    size: { control: "inline-radio", options: ["s", "m", "l"] },
    variant: { control: "inline-radio", options: ["boxed", "subtle"] },
  },
  render: (args) => ({
    components: { FormField, InputText },
    setup: () => ({ args, value: ref("") }),
    template: `<div style="max-width: 24rem"><FormField v-bind="args"><InputText v-model="value" /></FormField></div>`,
  }),
} satisfies Meta<typeof FormField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The label names the control; the helper describes it; required marks it. */
export const Default: Story = {};

/** The error replaces the helper and is read with the field. */
export const WithError: Story = { args: { error: "Use the format TCF-XXX-0000." } };

/** Every label position, side by side. */
export const LabelPositions: Story = {
  render: () => ({
    components: { FormField, InputText },
    setup: () => ({ positions: ["top", "side", "float", "ifta", "hidden"] as const }),
    template: `
      <div style="display: grid; gap: var(--space-4); max-width: 28rem">
        <FormField v-for="position in positions" :key="position" :label="'Label ' + position" :label-position="position" helper="Helper text">
          <InputText />
        </FormField>
      </div>`,
  }),
};

/** Optional fields in a mostly required form; an info tip next to the label; read-only and disabled. */
export const States: Story = {
  render: () => ({
    components: { FormField, InputText },
    template: `
      <div style="display: grid; gap: var(--space-4); max-width: 24rem">
        <FormField label="Supplier reference" optional><InputText /></FormField>
        <FormField label="Wall thickness" info="Measured at the thinnest section."><InputText suffix="mm" /></FormField>
        <FormField label="Owner" readonly><InputText model-value="M. Rossi" /></FormField>
        <FormField label="Division" disabled><InputText model-value="Powertrain" /></FormField>
      </div>`,
  }),
};

/** Floating labels: each placement, boxed and subtle, empty and filled. The label never covers the value. Subtle fields have no box, so every placement sits inside: one spacing from label to underline. */
export const FloatingLabels: Story = {
  render: () => ({
    components: { FormField, InputText },
    setup: () => ({
      placements: ["border", "inside", "above"] as const,
      variants: ["boxed", "subtle"] as const,
    }),
    template: `
      <div style="display: grid; grid-template-columns: repeat(2, 14rem); gap: var(--space-5) var(--space-4)">
        <template v-for="placement in placements" :key="placement">
          <template v-for="variant in variants" :key="variant">
            <div style="display: grid; gap: var(--space-4)">
              <FormField :label="'Part · ' + placement + ', ' + variant" label-position="float" :float-placement="placement" :variant="variant">
                <InputText />
              </FormField>
              <FormField :label="'Part · ' + placement + ', ' + variant" label-position="float" :float-placement="placement" :variant="variant">
                <InputText model-value="TCF-INL-0420" />
              </FormField>
            </div>
          </template>
        </template>
      </div>`,
  }),
};
