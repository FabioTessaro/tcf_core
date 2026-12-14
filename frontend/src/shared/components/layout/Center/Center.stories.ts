import type { Meta, StoryObj } from "@storybook/vue3-vite";

import Center from "./Center.vue";

const meta = {
  title: "Layout/Center",
  component: Center,
  tags: ["autodocs"],
  args: { axis: "across", measure: "text" },
  argTypes: {
    axis: { control: "inline-radio", options: ["across", "both"] },
    measure: { control: "inline-radio", options: ["text", "form", "content"] },
  },
  render: (args) => ({
    components: { Center },
    setup: () => ({ args }),
    template: `
      <div style="height: 20rem; background: var(--color-surface-2)">
        <Center v-bind="args">
          <h3 style="margin: 0">Release notes</h3>
          <p class="type-body" style="margin: 0">Body text keeps a readable measure: it stops at 640 px even when the space is wider, and the rest is margin. At 200 % text zoom the block grows to the full width before it wraps.</p>
        </Center>
      </div>`,
  }),
} satisfies Meta<typeof Center>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Across: Story = {};

/** One message in an empty region. */
export const AcrossAndDown: Story = { args: { axis: "both" } };

export const FormWidth: Story = { args: { measure: "form" } };

/** Centred by its own width, for short rows such as sign-in choices. */
export const ContentWidth: Story = {
  args: { axis: "both", measure: "content" },
  render: (args) => ({
    components: { Center },
    setup: () => ({ args }),
    template: `
      <div style="height: 14rem; background: var(--color-surface-2)">
        <Center v-bind="args">
          <button type="button" class="type-button">Sign in with your company account</button>
          <button type="button" class="type-button">Use a one-time code</button>
        </Center>
      </div>`,
  }),
};
