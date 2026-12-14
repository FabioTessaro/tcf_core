import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { FormField } from "../FormField";

import InputPassword from "./InputPassword.vue";

const rules = [
  { label: "At least 12 characters", test: (value: string) => value.length >= 12 },
  { label: "A number", test: (value: string) => /\d/.test(value) },
  { label: "An upper-case letter", test: (value: string) => /[A-Z]/.test(value) },
];

const meta = {
  title: "Forms/InputPassword",
  component: InputPassword,
  tags: ["autodocs"],
  args: { ariaLabel: "Password", autocomplete: "current-password" },
  render: (args) => ({
    components: { InputPassword },
    setup: () => ({ args, value: ref("") }),
    template: `<div style="max-width: 24rem"><InputPassword v-bind="args" v-model="value" /></div>`,
  }),
} satisfies Meta<typeof InputPassword>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Sign in: masked, the eye reveals; Caps Lock is said while focused. */
export const SignIn: Story = {};

/** A new password: rules tick live, the meter reads its level; the confirmation checks the match. */
export const NewPassword: Story = {
  render: () => ({
    components: { InputPassword, FormField },
    setup: () => ({ password: ref(""), again: ref(""), rules }),
    template: `
      <div style="display: grid; gap: var(--space-4); max-width: 24rem">
        <FormField label="New password"><InputPassword v-model="password" autocomplete="new-password" :rules="rules" meter /></FormField>
        <FormField label="Repeat it"><InputPassword v-model="again" autocomplete="new-password" :matches="password" /></FormField>
      </div>`,
  }),
};
