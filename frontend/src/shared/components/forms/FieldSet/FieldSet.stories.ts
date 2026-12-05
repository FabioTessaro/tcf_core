import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import FieldSet from "./FieldSet.vue";

const meta = {
  title: "Forms/FieldSet",
  component: FieldSet,
  tags: ["autodocs"],
  args: {
    legend: "Heat treatment",
    description: "Applied after printing, before machining.",
    variant: "boxed",
    collapsible: false,
    collapsed: false,
    switchable: false,
    disabled: false,
  },
  argTypes: { variant: { control: "inline-radio", options: ["boxed", "subtle", "filled"] } },
} satisfies Meta<typeof FieldSet>;

export default meta;
type Story = StoryObj<typeof meta>;

const fields = `
  <div style="display: grid; gap: var(--space-2)">
    <label class="type-field-label" for="temp">Temperature (°C)</label>
    <input id="temp" class="type-input" value="530" />
    <label class="type-field-label" for="time">Time (h)</label>
    <input id="time" class="type-input" value="6" />
  </div>`;

/** Groups related fields under a legend. */
export const Default: Story = {
  render: (args) => ({
    components: { FieldSet },
    setup: () => ({ args }),
    template: `<FieldSet v-bind="args">${fields}</FieldSet>`,
  }),
};

/** A switch in the legend turns the whole group on and off. */
export const Switchable: Story = {
  args: { switchable: true },
  render: (args) => ({
    components: { FieldSet },
    setup: () => ({ args, enabled: ref(true) }),
    template: `<FieldSet v-bind="args" v-model:enabled="enabled">${fields}</FieldSet>`,
  }),
};

export const Collapsible: Story = {
  args: { collapsible: true, variant: "subtle" },
  render: Default.render,
};

export const WithError: Story = {
  args: { error: "Temperature and time don't match the alloy." },
  render: Default.render,
};
