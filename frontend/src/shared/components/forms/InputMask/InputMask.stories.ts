import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { FormField } from "../FormField";

import InputMask from "./InputMask.vue";

const meta = {
  title: "Forms/InputMask",
  component: InputMask,
  tags: ["autodocs"],
  args: { ariaLabel: "Part number", mask: "TCF-AAA-9999", showComplete: true },
  render: (args) => ({
    components: { InputMask },
    setup: () => ({ args, value: ref("") }),
    template: `<div style="max-width: 20rem"><InputMask v-bind="args" v-model="value" /></div>`,
  }),
} satisfies Meta<typeof InputMask>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Literals are placed for you; the slots still to fill show as you type; incomplete on blur is an error. */
export const PartNumber: Story = {};

/** Masks for a date and a phone; keepLiterals stores the separators too. */
export const Patterns: Story = {
  render: () => ({
    components: { InputMask, FormField },
    setup: () => ({ date: ref(""), phone: ref("") }),
    template: `
      <div style="display: grid; gap: var(--space-4); max-width: 20rem">
        <FormField label="Date" helper="DD/MM/YYYY"><InputMask v-model="date" mask="99/99/9999" keep-literals icon="calendar_today" /></FormField>
        <FormField label="Phone"><InputMask v-model="phone" mask="+39 999 999 9999" /></FormField>
        <p class="type-caption">Stored: {{ date || '—' }} · {{ phone || '—' }}</p>
      </div>`,
  }),
};
