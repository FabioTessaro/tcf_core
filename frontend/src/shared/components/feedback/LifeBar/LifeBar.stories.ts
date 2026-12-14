import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import LifeBar from "./LifeBar.vue";

const meta = {
  title: "Feedback/LifeBar",
  component: LifeBar,
  tags: ["autodocs"],
  args: { duration: 6000, tone: "info", paused: false },
  argTypes: {
    tone: { control: "inline-radio", options: ["info", "success", "warning", "danger"] },
  },
} satisfies Meta<typeof LifeBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Along the bottom of a message; hovering holds it. */
export const OnAMessage: Story = {
  render: (args) => ({
    components: { LifeBar },
    setup: () => ({ args, hover: ref(false), run: ref(0) }),
    template: `
      <div style="display: grid; gap: var(--space-3); max-width: 22rem">
        <div :key="run" style="background: var(--color-surface-raised); box-shadow: var(--shadow-1)"
             @mouseenter="hover = true" @mouseleave="hover = false">
          <p class="type-body" style="margin: 0; padding: var(--space-3) var(--space-4)">Revision C released.</p>
          <LifeBar v-bind="args" :paused="hover" @end="run++" />
        </div>
      </div>`,
  }),
};

export const Tones: Story = {
  render: () => ({
    components: { LifeBar },
    setup: () => ({ tones: ["info", "success", "warning", "danger"] as const }),
    template: `
      <div style="display: grid; gap: var(--space-4); max-width: 22rem">
        <LifeBar v-for="tone in tones" :key="tone" :tone="tone" :duration="8000" />
      </div>`,
  }),
};
