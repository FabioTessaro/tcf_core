import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { onBeforeUnmount } from "vue";

import { Button } from "@shared/components/primitives";
import { registerHotkey } from "@shared/composables";

import HotkeysHelp from "./HotkeysHelp.vue";

const meta = {
  title: "Overlays/HotkeysHelp",
  component: HotkeysHelp,
  tags: ["autodocs"],
} satisfies Meta<typeof HotkeysHelp>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Press ? anywhere outside a field, or the button. The preview mounts the one HotkeysHelp, as the app does; the page's group comes first. */
export const Default: Story = {
  render: () => ({
    components: { Button },
    setup: () => {
      const noop = () => undefined;
      const off = [
        registerHotkey({
          id: "story-save",
          keys: ["mod", "s"],
          label: "Save",
          group: "Part editor",
          run: noop,
        }),
        registerHotkey({
          id: "story-parts",
          keys: [["g"], ["p"]],
          label: "Go to parts",
          group: "Part editor",
          run: noop,
        }),
      ];
      onBeforeUnmount(() => off.forEach((remove) => remove()));
      const press = () =>
        document.body.dispatchEvent(
          new KeyboardEvent("keydown", { key: "?", shiftKey: true, bubbles: true }),
        );
      return { press };
    },
    template: `
      <Button label="Keyboard shortcuts" icon="keyboard" @click="press" />`,
  }),
};
