import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { Button } from "@shared/components/primitives";
import { useToast } from "@shared/composables";

import { askConfirm, forgetConfirms } from "./askConfirm";
import ConfirmDialog from "./ConfirmDialog.vue";

const meta = {
  title: "Overlays/ConfirmDialog",
  component: ConfirmDialog,
  tags: ["autodocs"],
  args: {
    open: false,
    title: "Delete TCF-INL-0420?",
    message: "The part and its 4 revisions are removed for everyone. This can't be undone.",
    confirmLabel: "Delete",
    tone: "danger",
  },
  argTypes: { tone: { control: "inline-radio", options: ["primary", "danger"] } },
  render: (args) => ({
    components: { ConfirmDialog, Button },
    setup: () => ({ args, open: ref(false) }),
    template: `
      <Button label="Delete part" severity="danger" @click="open = true" />
      <ConfirmDialog v-bind="args" v-model:open="open" />`,
  }),
} satisfies Meta<typeof ConfirmDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Danger: focus starts on Cancel; Escape cancels. */
export const Danger: Story = {};

/** Type the name to unlock the action. */
export const TypeToConfirm: Story = { args: { typeToConfirm: "TCF-INL-0420" } };

/** From code, through the dialog host; "Don't ask again today" is remembered on this device. */
export const FromCode: Story = {
  render: () => ({
    components: { Button },
    setup: () => {
      const toast = useToast();
      const ask = async () => {
        const result = await askConfirm({
          title: "Release revision C?",
          message: "Suppliers are notified at once.",
          confirmLabel: "Release",
          rememberKey: "release-revision",
        });
        toast.show({
          severity: result ? "success" : "info",
          summary: result ? "Released" : "Cancelled",
        });
      };
      return { ask, forget: forgetConfirms };
    },
    template: `
      <div style="display: flex; gap: var(--space-3)">
        <Button label="Release" severity="primary" fill="solid" @click="ask" />
        <Button label="Ask again" fill="text" @click="forget" />
      </div>`,
  }),
};
