import type { Meta, StoryObj } from "@storybook/vue3-vite";

import KeyboardKey from "./KeyboardKey.vue";

const meta = {
  title: "Primitives/KeyboardKey",
  component: KeyboardKey,
  tags: ["autodocs"],
  args: { keys: ["mod", "k"], size: "m" },
  argTypes: { size: { control: "inline-radio", options: ["s", "m"] } },
} satisfies Meta<typeof KeyboardKey>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Ctrl on Windows and Linux, ⌘ on macOS: the platform of the viewer. */
export const Default: Story = {};

export const SizesAndCombinations: Story = {
  render: () => ({
    components: { KeyboardKey },
    template: `
      <div class="type-body" style="display: grid; grid-template-columns: max-content max-content; gap: var(--space-3) var(--space-6); align-items: center">
        <span>Single, S and M</span><span style="display: flex; gap: var(--space-2)"><KeyboardKey keys="escape" size="s" /><KeyboardKey keys="escape" /></span>
        <span>Combination</span><KeyboardKey :keys="['mod', 'shift', 's']" />
        <span>Arrows</span><span style="display: flex; gap: var(--space-1)"><KeyboardKey keys="up" /><KeyboardKey keys="down" /><KeyboardKey keys="left" /><KeyboardKey keys="right" /></span>
        <span>In a menu</span><span style="display: flex; gap: var(--space-5); justify-content: space-between; min-width: 12rem">Duplicate <KeyboardKey :keys="['mod', 'd']" size="s" /></span>
        <span>In text</span><span>Press <KeyboardKey keys="?" size="s" /> for all shortcuts.</span>
      </div>`,
  }),
};
