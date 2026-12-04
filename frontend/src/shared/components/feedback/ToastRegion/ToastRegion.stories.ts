import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { Button } from "@shared/components/primitives";
import { useToast } from "@shared/composables";

import ToastRegion from "./ToastRegion.vue";

// The preview mounts the app's region (top-left, as in App.vue); these
// stories show toasts through it with useToast.
const meta = {
  title: "Feedback/ToastRegion",
  component: ToastRegion,
  tags: ["autodocs"],
} satisfies Meta<typeof ToastRegion>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Show a few: at most 3, then "+n more"; success leaves after 5 s, with an action 10 s, warning 8 s, errors stay. F6 reaches the actions. */
export const Show: Story = {
  render: () => ({
    components: { Button },
    setup: () => {
      const { show, clear } = useToast();
      let n = 0;
      const samples = [
        () => show({ severity: "success", summary: "Draft saved" }),
        () => show({ severity: "info", summary: "Sync finished", detail: "42 drawings updated." }),
        () =>
          show({
            severity: "success",
            summary: "Part released",
            actions: [{ label: "Undo", run: () => {} }],
          }),
        () => show({ severity: "warning", summary: "Certificate expires soon" }),
        () =>
          show({
            severity: "danger",
            summary: "Upload failed",
            detail: "Over 20 MB.",
            actions: [{ label: "Retry", run: () => {} }],
          }),
      ];
      const next = () => samples[n++ % samples.length]?.();
      return { next, clear };
    },
    template: `
      <div style="display: flex; gap: var(--space-2); justify-content: flex-end">
        <Button label="Show a toast" severity="primary" fill="solid" @click="next" />
        <Button label="Clear" fill="text" @click="clear" />
      </div>`,
  }),
};
