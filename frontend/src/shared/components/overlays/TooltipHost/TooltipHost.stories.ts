import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { Button } from "@shared/components/primitives";
import { vTooltip } from "@shared/directives";

import TooltipHost from "./TooltipHost.vue";

// The host is mounted once by the preview (as in App.vue); these stories use
// v-tooltip, which it draws.
const meta = {
  title: "Overlays/Tooltip",
  component: TooltipHost,
  tags: ["autodocs"],
} satisfies Meta<typeof TooltipHost>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Hover (400 ms) or Tab to a control; a long-press on touch shows it for 1.5 s. Moving to the next shows it at once. */
export const Types: Story = {
  render: () => ({
    components: { Button },
    directives: { tooltip: vTooltip },
    template: `
      <div style="display: flex; gap: var(--space-6); align-items: center; padding: var(--space-7) var(--space-4)">
        <Button label="Download" icon="download" icon-only fill="text" />
        <Button label="Save" icon="save" icon-only fill="text" :shortcut="['mod', 'S']" />
        <span v-tooltip="'Released revisions can no longer be edited; raise a new one.'" tabindex="0" class="type-body" style="display: inline-flex; gap: var(--space-1); align-items: center">Rev C · locked</span>
        <Button label="Export" disabled disabled-reason="Select parts to export" />
      </div>`,
  }),
};

/** Top by default; it flips to stay in view and the arrow stays on the target. */
export const Placement: Story = {
  render: () => ({
    directives: { tooltip: vTooltip },
    template: `
      <div style="display: flex; gap: var(--space-7); padding: var(--space-8)">
        <button v-for="side in ['top', 'bottom', 'right', 'left']" :key="side" v-tooltip="{ text: side, placement: side }" class="type-button" type="button">{{ side }}</button>
      </div>`,
  }),
};
