import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { FormField } from "../FormField";

import ToggleSwitch from "./ToggleSwitch.vue";

const meta = {
  title: "Forms/ToggleSwitch",
  component: ToggleSwitch,
  tags: ["autodocs"],
  args: {
    label: "E-mail notifications",
    description: "A summary every morning.",
    labelPlacement: "end",
  },
  argTypes: { labelPlacement: { control: "inline-radio", options: ["start", "end"] } },
  render: (args) => ({
    components: { ToggleSwitch },
    setup: () => ({ args, value: ref(true) }),
    template: `<ToggleSwitch v-bind="args" v-model="value" />`,
  }),
} satisfies Meta<typeof ToggleSwitch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Applies at once; on phones the thumb can be dragged. */
export const Default: Story = {};

export const Slanted: Story = { args: { slanted: true } };

/** Saved on the server: flips at once, reverts with the reason when the save fails (every other time here). */
export const Saved: Story = {
  render: () => ({
    components: { ToggleSwitch, FormField },
    setup: () => {
      let calls = 0;
      const save = () =>
        new Promise((resolve, reject) =>
          setTimeout(
            () =>
              (calls += 1) % 2 ? resolve(true) : reject(new Error("The server did not answer.")),
            800,
          ),
        );
      return { value: ref(false), save };
    },
    template: `
      <FormField label="Sync with the ERP" label-position="hidden">
        <ToggleSwitch v-model="value" label="Sync with the ERP" :save="save" />
      </FormField>`,
  }),
};
