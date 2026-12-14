import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { FormField } from "../FormField";

import InputTags from "./InputTags.vue";

const meta = {
  title: "Forms/InputTags",
  component: InputTags,
  tags: ["autodocs"],
  args: { ariaLabel: "Keywords", placeholder: "Add a keyword" },
  render: (args) => ({
    components: { InputTags },
    setup: () => ({ args, value: ref(["plenum", "inlet"]) }),
    template: `<div style="max-width: 28rem"><InputTags v-bind="args" v-model="value" /></div>`,
  }),
} satisfies Meta<typeof InputTags>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Enter, comma or Tab adds; a pasted list splits; Backspace and the arrows move through the chips. */
export const Default: Story = {};

/** Many chips: the box grows to three lines, then scrolls; clear-all stays bottom right. */
export const Many: Story = {
  render: (args) => ({
    components: { InputTags },
    setup: () => ({
      args,
      value: ref(["plenum", "inlet", "outlet", "damper", "diffuser", "duct", "runner", "grille"]),
    }),
    template: `<div style="max-width: 28rem"><InputTags v-bind="args" v-model="value" /></div>`,
  }),
};

/** Suggestions as you type. */
export const Suggestions: Story = {
  args: { suggestions: ["damper", "diffuser", "duct", "inlet", "outlet", "plenum", "runner"] },
};

/** Each chip is checked: a rejected one is marked and clicking it puts it back to fix. */
export const Validated: Story = {
  render: () => ({
    components: { InputTags, FormField },
    setup: () => ({
      value: ref(["TCF-INL-0420", "INL-42"]),
      validate: (value: string) =>
        /^TCF-[A-Z]{3}-\d{4}$/.test(value) ? undefined : "Use the format TCF-XXX-0000.",
    }),
    template: `
      <div style="max-width: 28rem">
        <FormField label="Related parts"><InputTags v-model="value" :validate="validate" mono :max="6" /></FormField>
      </div>`,
  }),
};
