import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import SelectButton from "./SelectButton.vue";

const options = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year", disabled: true },
];

const meta = {
  title: "Forms/SelectButton",
  component: SelectButton,
  tags: ["autodocs"],
  args: { ariaLabel: "Period", options, look: "default" },
  argTypes: { look: { control: "inline-radio", options: ["default", "contrast", "subtle"] } },
  render: (args) => ({
    components: { SelectButton },
    setup: () => ({ args, value: ref("week") }),
    template: `<SelectButton v-bind="args" v-model="value" />`,
  }),
} satisfies Meta<typeof SelectButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One choice: a radio group, the selection slides; arrows move it. */
export const Default: Story = {};

/** Icons only, for a view switch. */
export const Icons: Story = {
  args: {
    iconOnly: true,
    ariaLabel: "View",
    options: [
      { value: "list", label: "List", icon: "list" },
      { value: "grid", label: "Grid", icon: "grid_view" },
    ],
  },
  render: (args) => ({
    components: { SelectButton },
    setup: () => ({ args, value: ref("list") }),
    template: `<SelectButton v-bind="args" v-model="value" />`,
  }),
};

/** Several: each segment is a pressed button. */
export const Multiple: Story = {
  args: { multiple: true, ariaLabel: "Working days" },
  render: (args) => ({
    components: { SelectButton },
    setup: () => ({
      args: {
        ...args,
        options: ["Mon", "Tue", "Wed", "Thu", "Fri"].map((day) => ({ value: day, label: day })),
      },
      value: ref(["Mon", "Wed"]),
    }),
    template: `<SelectButton v-bind="args" v-model="value" />`,
  }),
};
