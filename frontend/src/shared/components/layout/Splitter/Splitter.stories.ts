import type { Meta, StoryObj } from "@storybook/vue3-vite";

import Splitter from "./Splitter.vue";

const meta = {
  title: "Layout/Splitter",
  component: Splitter,
  tags: ["autodocs"],
  args: {
    orientation: "horizontal",
    mobile: "stack",
    panes: [
      { key: "tree", label: "Assembly", size: 30 },
      { key: "viewer", label: "Viewer", required: true },
      { key: "props", label: "Properties", size: 25 },
    ],
  },
  argTypes: {
    orientation: { control: "inline-radio", options: ["horizontal", "vertical"] },
    mobile: { control: "inline-radio", options: ["stack", "sheet"] },
  },
} satisfies Meta<typeof Splitter>;

export default meta;
type Story = StoryObj<typeof meta>;

const render: Story["render"] = (args) => ({
  components: { Splitter },
  setup: () => ({ args }),
  template: `
    <div style="height: 24rem; border: var(--line-hair) solid var(--color-line)">
      <Splitter v-bind="args">
        <template #tree><p class="type-body" style="padding: var(--space-3)">Assembly tree</p></template>
        <template #viewer><p class="type-body" style="padding: var(--space-3)">3D viewer</p></template>
        <template #props><p class="type-body" style="padding: var(--space-3)">Properties</p></template>
      </Splitter>
    </div>`,
});

/** Drag or use the arrows on a gutter; past the minimum it snaps closed, Enter restores. */
export const Horizontal: Story = { render };

export const Vertical: Story = {
  args: {
    orientation: "vertical",
    panes: [
      { key: "tree", label: "Viewer", size: 60 },
      { key: "viewer", label: "Log" },
      { key: "props", label: "Console", size: 15 },
    ],
  },
  render,
};

/** Remembers the sizes. */
export const Persisted: Story = { args: { persist: "tcf_core.stories.splitter" }, render };
