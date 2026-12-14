import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { onBeforeUnmount, ref } from "vue";

import ProgressBar from "./ProgressBar.vue";

const meta = {
  title: "Feedback/ProgressBar",
  component: ProgressBar,
  tags: ["autodocs"],
  args: { label: "Exporting STEP files", value: 40, max: 100, tone: "accent", showValue: true },
  argTypes: { tone: { control: "inline-radio", options: ["accent", "success", "danger"] } },
} satisfies Meta<typeof ProgressBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Tones: Story = {
  render: () => ({
    components: { ProgressBar },
    template: `
      <div style="display: grid; gap: var(--space-5); max-width: 30rem">
        <ProgressBar label="Exporting STEP files" :value="40" time-left="2 min left" />
        <ProgressBar label="Tests passed" :value="100" tone="success" />
        <ProgressBar label="Upload failing" :value="70" tone="danger" />
        <ProgressBar label="Preparing the build" />
      </div>`,
  }),
};

/** Eases to each value; never moves backwards. */
export const Running: Story = {
  render: () => ({
    components: { ProgressBar },
    setup() {
      const value = ref(0);
      const timer = setInterval(
        () => (value.value = value.value >= 100 ? 0 : value.value + 7),
        600,
      );
      onBeforeUnmount(() => clearInterval(timer));
      return { value };
    },
    template: `<div style="max-width: 30rem"><ProgressBar label="Uploading scans" :value="value" /></div>`,
  }),
};

export const Indeterminate: Story = { args: { value: undefined, label: "Preparing the build" } };
