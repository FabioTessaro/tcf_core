import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { Button } from "../../primitives/Button";
import { FormField } from "../FormField";
import { InputNumber } from "../InputNumber";
import { InputText } from "../InputText";

import Form from "./Form.vue";

const meta = {
  title: "Forms/Form",
  component: Form,
  tags: ["autodocs"],
} satisfies Meta<typeof Form>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Save: the pretend server answers with field errors, shown on the fields and in a focused summary of links (FE-CLI-003). */
export const ServerErrors: Story = {
  render: () => ({
    components: { TcfForm: Form, FormField, InputText, InputNumber, Button },
    setup: () => {
      const errors = ref<Record<string, string>>({});
      const message = ref<string>();
      const code = ref("TCF-INL-0420");
      const quantity = ref<number | null>(0);
      const submit = () => {
        errors.value = { code: "This number is already used.", quantity: "Enter at least 1." };
        message.value = undefined;
      };
      return { errors, message, code, quantity, submit };
    },
    template: `
      <TcfForm :errors="errors" :message="message" style="max-width: 24rem; display: grid; gap: var(--space-4)" @submit="submit">
        <FormField label="Part number" name="code"><InputText v-model="code" mono /></FormField>
        <FormField label="Quantity" name="quantity"><InputNumber v-model="quantity" :min="1" /></FormField>
        <div><Button type="submit" label="Save" severity="primary" fill="solid" /></div>
      </TcfForm>`,
  }),
};
