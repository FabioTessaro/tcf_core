import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { Button } from "../../primitives/Button";
import { FormField } from "../FormField";
import { InputGroupAddon } from "../InputGroupAddon";
import { InputNumber } from "../InputNumber";
import { InputText } from "../InputText";
import { Select } from "../Select";

import InputGroup from "./InputGroup.vue";

const meta = {
  title: "Forms/InputGroup",
  component: InputGroup,
  tags: ["autodocs"],
} satisfies Meta<typeof InputGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Text, icon, button and control add-ons joined to a field; the add-ons describe it. */
export const AddOns: Story = {
  render: () => ({
    components: { InputGroup, InputGroupAddon, InputText, InputNumber, Select, Button, FormField },
    setup: () => ({
      url: ref("portal.example.com/p/INL-0420"),
      amount: ref(120),
      unit: ref("l/min"),
      units: [
        { value: "l/min", label: "l/min" },
        { value: "m3/h", label: "m³/h" },
      ],
    }),
    template: `
      <div style="display: grid; gap: var(--space-4); max-width: 28rem">
        <FormField label="Link">
          <InputGroup>
            <InputGroupAddon>https://</InputGroupAddon>
            <InputText v-model="url" readonly />
            <InputGroupAddon kind="button"><Button label="Copy" icon="content_copy" icon-only /></InputGroupAddon>
          </InputGroup>
        </FormField>
        <FormField label="Flow">
          <InputGroup>
            <InputNumber v-model="amount" />
            <InputGroupAddon kind="control"><Select v-model="unit" :options="units" aria-label="Unit" /></InputGroupAddon>
          </InputGroup>
        </FormField>
        <FormField label="Search">
          <InputGroup>
            <InputGroupAddon kind="icon" icon="search" />
            <InputText placeholder="Part number" />
          </InputGroup>
        </FormField>
      </div>`,
  }),
};

/** A checkbox add-on turns the field on and moves focus into it. */
export const CheckboxAddOn: Story = {
  render: () => ({
    components: { InputGroup, InputGroupAddon, InputNumber, FormField },
    setup: () => ({ on: ref(false), days: ref(18) }),
    template: `
      <div style="max-width: 20rem">
        <FormField label="Custom lead time">
          <InputGroup>
            <InputGroupAddon v-model="on" kind="checkbox" label="Use a custom lead time" />
            <InputNumber v-model="days" suffix="days" />
          </InputGroup>
        </FormField>
      </div>`,
  }),
};
