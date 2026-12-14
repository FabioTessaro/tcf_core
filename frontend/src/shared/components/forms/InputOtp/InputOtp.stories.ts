import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import InputOtp from "./InputOtp.vue";

const meta = {
  title: "Forms/InputOtp",
  component: InputOtp,
  tags: ["autodocs"],
  args: { ariaLabel: "Verification code", length: 6, mode: "numeric" },
  argTypes: { mode: { control: "inline-radio", options: ["numeric", "alphanumeric"] } },
  render: (args) => ({
    components: { InputOtp },
    setup: () => ({ args, value: ref("") }),
    template: `<InputOtp v-bind="args" v-model="value" />`,
  }),
} satisfies Meta<typeof InputOtp>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** The last character verifies at once: locked while verifying, then accepted. */
export const Verifying: Story = {
  render: (args) => ({
    components: { InputOtp },
    setup: () => {
      const value = ref("");
      const verifying = ref(false);
      const verified = ref(false);
      const complete = () => {
        verifying.value = true;
        setTimeout(() => {
          verifying.value = false;
          verified.value = true;
        }, 1200);
      };
      return { args, value, verifying, verified, complete };
    },
    template: `<InputOtp v-bind="args" v-model="value" :verifying="verifying" :verified="verified" @complete="complete" />`,
  }),
};

export const Alphanumeric: Story = { args: { mode: "alphanumeric", length: 8, groupBy: 4 } };

/** Custom grouping: sizes in order. */
export const CustomGroups: Story = { args: { length: 8, groups: [3, 2, 3] } };
