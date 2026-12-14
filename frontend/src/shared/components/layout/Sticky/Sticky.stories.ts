import type { Meta, StoryObj } from "@storybook/vue3-vite";

import Sticky from "./Sticky.vue";

const meta = {
  title: "Layout/Sticky",
  component: Sticky,
  tags: ["autodocs"],
  args: { edge: "top" },
} satisfies Meta<typeof Sticky>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Scroll the region: two top bars stack, a line appears when they stick, the action bar stays at the bottom. */
export const InAScrollRegion: Story = {
  render: () => ({
    components: { Sticky },
    template: `
      <div style="height: 24rem; overflow-y: auto; border: var(--line-hair) solid var(--color-line)">
        <div class="type-body" style="padding: var(--space-4)">Intro above the bars.</div>
        <Sticky style="padding: var(--space-3) var(--space-4)"><h2 style="margin: 0">Plenum, upper</h2></Sticky>
        <Sticky style="padding: var(--space-2) var(--space-4)"><span class="type-navigation">Overview · Drawings · Tests</span></Sticky>
        <div style="display: grid; gap: var(--space-3); padding: var(--space-4)">
          <template v-for="n in 12" :key="n">
            <label class="type-field-label" :for="'f' + n">Field {{ n }}</label>
            <input :id="'f' + n" class="type-input" />
          </template>
        </div>
        <Sticky edge="bottom">
          <button type="button" class="type-button">Cancel</button>
          <button type="button" class="type-button">Save</button>
        </Sticky>
      </div>`,
  }),
};
