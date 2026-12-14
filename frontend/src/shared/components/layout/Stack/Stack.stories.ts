import type { Meta, StoryObj } from "@storybook/vue3-vite";

import Stack from "./Stack.vue";

const block = (text: string) =>
  `<div style="padding: var(--space-3); background: var(--color-accent-subtle); border: var(--line-hair) solid var(--color-accent)" class="type-body">${text}</div>`;

const meta = {
  title: "Layout/Stack",
  component: Stack,
  tags: ["autodocs"],
  args: { gap: "4", align: "stretch", dividers: false },
  argTypes: {
    gap: { control: "inline-radio", options: ["1", "2", "3", "4", "5", "6"] },
    align: { control: "inline-radio", options: ["stretch", "start"] },
  },
  render: (args) => ({
    components: { Stack },
    setup: () => ({ args }),
    template: `<Stack v-bind="args">${["One", "Two", "Three"].map(block).join("")}</Stack>`,
  }),
} satisfies Meta<typeof Stack>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Start: Story = { args: { align: "start" } };

/** Gap 0 and a 1 px line, for lists. */
export const Dividers: Story = {
  render: () => ({
    components: { Stack },
    template: `
      <Stack as="ul" dividers style="max-width: 24rem">
        <li v-for="item in ['Plenum, upper', 'Throttle body', 'Sensor port']" :key="item" class="type-body"
            style="padding: var(--space-3) 0">{{ item }}</li>
      </Stack>`,
  }),
};

/** Nested gaps: 8 within a field, 16 between fields, 24 between groups, 32 between sections (24 and 32 drop a step on phones). */
export const NestedForm: Story = {
  render: () => ({
    components: { Stack },
    template: `
      <Stack gap="6" style="max-width: 24rem">
        <Stack gap="5" v-for="group in ['Part', 'Material']" :key="group">
          <h3 style="margin: 0">{{ group }}</h3>
          <Stack gap="4">
            <Stack gap="2" v-for="field in ['Name', 'Number']" :key="field">
              <label class="type-field-label" :for="group + field">{{ field }}</label>
              <input :id="group + field" class="type-input" />
            </Stack>
          </Stack>
        </Stack>
      </Stack>`,
  }),
};
