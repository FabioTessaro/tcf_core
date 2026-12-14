import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { FormField } from "../FormField";
import { RadioButton } from "../RadioButton";

import RadioGroup from "./RadioGroup.vue";

const options = [
  { value: "low", label: "Low", description: "Handled this week" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High", description: "Someone is paged at once" },
];

const meta = {
  title: "Forms/RadioGroup",
  component: RadioGroup,
  tags: ["autodocs"],
  args: { ariaLabel: "Priority", options, orientation: "vertical" },
  argTypes: { orientation: { control: "inline-radio", options: ["vertical", "horizontal"] } },
  render: (args) => ({
    components: { RadioGroup },
    setup: () => ({ args, value: ref("normal") }),
    template: `<RadioGroup v-bind="args" v-model="value" />`,
  }),
} satisfies Meta<typeof RadioGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One tab stop; the arrows move and choose. */
export const Default: Story = {};

export const Horizontal: Story = { args: { orientation: "horizontal" } };

/** Cards: the whole card is the target; icons on top. */
export const Cards: Story = {
  render: () => ({
    components: { RadioGroup, RadioButton, FormField },
    setup: () => ({ value: ref("model") }),
    template: `
      <FormField label="Deliverable" group>
        <RadioGroup v-model="value" cards orientation="horizontal">
          <RadioButton value="model" label="3D model" description="STEP and native" icon="view_in_ar" />
          <RadioButton value="drawing" label="2D drawing" description="PDF and DXF" icon="picture_as_pdf" />
          <RadioButton value="bom" label="Bill of materials" description="XLSX" icon="description" disabled />
        </RadioGroup>
      </FormField>`,
  }),
};
