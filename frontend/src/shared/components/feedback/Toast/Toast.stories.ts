import type { Meta, StoryObj } from "@storybook/vue3-vite";

import type { Toast as ToastItem } from "@shared/composables";

import Toast from "./Toast.vue";

const toast = (overrides: Partial<ToastItem>): ToastItem => ({
  id: 1,
  severity: "success",
  summary: "Revision C released",
  actions: [],
  contrast: false,
  life: 0,
  ...overrides,
});

const meta = {
  title: "Feedback/Toast",
  component: Toast,
  tags: ["autodocs"],
  args: {
    toast: toast({
      detail: "Suppliers notified by email.",
      actions: [
        { label: "View", run: () => {} },
        { label: "Undo", run: () => {} },
      ],
      life: 10000,
    }),
  },
} satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Summary, detail, up to two actions, ×, and the life bar (paused on hover). */
export const Anatomy: Story = {};

/** Four severities, contrast, and the optional cut on either side. */
export const Severities: Story = {
  render: () => ({
    components: { Toast },
    setup: () => ({
      toasts: [
        toast({ id: 1, summary: "Saved" }),
        toast({
          id: 2,
          severity: "info",
          summary: "Sync finished",
          detail: "42 drawings updated.",
        }),
        toast({ id: 3, severity: "warning", summary: "Certificate expires soon" }),
        toast({
          id: 4,
          severity: "danger",
          summary: "Upload failed",
          detail: "Over 20 MB.",
          actions: [{ label: "Retry", run: () => {} }],
        }),
        toast({
          id: 5,
          severity: "info",
          summary: "Moved to archive",
          contrast: true,
          actions: [{ label: "Undo", run: () => {} }],
        }),
      ],
    }),
    template: `
      <div style="display: grid; gap: var(--space-2); justify-items: start">
        <Toast v-for="item in toasts" :key="item.id" :toast="item" />
        <Toast :toast="toasts[0]" cut="right" />
        <Toast :toast="toasts[1]" cut="left" />
      </div>`,
  }),
};
