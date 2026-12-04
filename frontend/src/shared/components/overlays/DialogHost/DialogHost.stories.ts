import type { Meta, StoryObj } from "@storybook/vue3-vite";

import DialogHost from "./DialogHost.vue";

// The host is mounted once by the preview (as in App.vue); see the Dialog's
// Dynamic story for dialogs opened from code.
const meta = {
  title: "Overlays/DialogHost",
  component: DialogHost,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "One per app, at the root: shows the dialogs opened with useDialog, one at a time, first in, first out. See Overlays/Dialog › Dynamic.",
      },
    },
  },
} satisfies Meta<typeof DialogHost>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Nothing on screen until code asks for a dialog. */
export const Idle: Story = {
  render: () => ({ template: `<p class="type-body">No dialog requested.</p>` }),
};
