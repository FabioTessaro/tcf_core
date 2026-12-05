import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import TextArea from "./TextArea.vue";

const meta = {
  title: "Forms/TextArea",
  component: TextArea,
  tags: ["autodocs"],
  args: {
    ariaLabel: "Change note",
    placeholder: "What changed and why",
    maxlength: 200,
    autoGrow: true,
  },
  argTypes: { counter: { control: "inline-radio", options: ["auto", "always", "never"] } },
  render: (args) => ({
    components: { TextArea },
    setup: () => ({ args, value: ref("") }),
    template: `<div style="max-width: 28rem"><TextArea v-bind="args" v-model="value" /></div>`,
  }),
} satisfies Meta<typeof TextArea>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Grows from 3 rows to 10, then scrolls; the counter appears from 80 % of the limit. */
export const Default: Story = {};

/** A fixed height shows the resize handle. */
export const Fixed: Story = { args: { autoGrow: false, rows: 5 } };

/** Ctrl / ⌘ + Enter submits (the comment box of a thread). */
export const SubmitOnModEnter: Story = { args: { submitOnModEnter: true, counter: "always" } };

export const ReadOnly: Story = {
  args: { readonly: true, modelValue: "Checked against CFD run 118; runner length confirmed." },
};
