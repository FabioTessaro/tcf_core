import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { defineComponent, ref } from "vue";

import { Button } from "@shared/components/primitives";
import { openDialog, useToast } from "@shared/composables";

import Dialog from "./Dialog.vue";

const meta = {
  title: "Overlays/Dialog",
  component: Dialog,
  tags: ["autodocs"],
  args: {
    open: false,
    title: "New revision",
    subtitle: "TCF-INL-0420 · Plenum, upper",
    size: "m",
    position: "center",
    primaryLabel: "Create",
    cancelLabel: "Cancel",
  },
  argTypes: {
    size: { control: "inline-radio", options: ["s", "m", "l", "xl", "full"] },
    position: { control: "inline-radio", options: ["center", "top", "top-right", "bottom"] },
    scroll: { control: "inline-radio", options: ["body", "page"] },
  },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

const form = `
  <div style="display: grid; gap: var(--space-3)">
    <label class="type-field-label" for="number">Part number</label>
    <input id="number" class="type-input" value="TCF-INL-0420" @input="dirty = true" />
    <label class="type-field-label" for="note">Change note</label>
    <textarea id="note" class="type-input" rows="3" placeholder="What changed and why" @input="dirty = true"></textarea>
  </div>`;

/** A form: focus on the first field; type something, then press Escape: the footer asks before discarding. On phones: full screen. */
export const Form: Story = {
  render: (args) => ({
    components: { PortalDialog: Dialog, Button },
    setup: () => ({ args, open: ref(false), dirty: ref(false) }),
    template: `
      <Button label="New revision" severity="primary" fill="solid" @click="open = true; dirty = false" />
      <PortalDialog v-bind="args" v-model:open="open" :dirty="dirty" @primary="open = false">
        ${form}
        <template #footer-start><Button label="Save draft" fill="text" @click="open = false" /></template>
      </PortalDialog>`,
  }),
};

/** Full screen (as on phones): slides up from the bottom, and back down on closing. */
export const FullScreen: Story = {
  ...Form,
  args: { fullScreen: true },
};

/** The body scrolls between a fixed header and footer; rules appear once it scrolls. */
export const Scrolling: Story = {
  render: (args) => ({
    components: { PortalDialog: Dialog, Button },
    setup: () => ({ args, open: ref(true) }),
    template: `
      <Button label="Select drawings" @click="open = true" />
      <PortalDialog v-bind="args" v-model:open="open" title="Select drawings" subtitle="" primary-label="Add 2" @primary="open = false">
        <p v-for="n in 30" :key="n" class="type-body" style="margin: 0; padding: var(--space-2) 0; border-bottom: var(--line-hair) solid var(--color-line)">TCF-INL-04{{ 10 + n }}</p>
      </PortalDialog>`,
  }),
};

/** Draggable (by the header; focus it and use the arrows, Home re-centres) and maximisable. */
export const Options: Story = {
  render: (args) => ({
    components: { PortalDialog: Dialog, Button },
    setup: () => ({ args, open: ref(true) }),
    template: `
      <Button label="Open" @click="open = true" />
      <PortalDialog v-bind="args" v-model:open="open" draggable maximizable size="l" @primary="open = false">${form}</PortalDialog>`,
  }),
  args: { dirty: false },
};

/** Non-modal: no scrim, the page stays usable; F6 moves between the page and the dialog. */
export const NonModal: Story = {
  render: (args) => ({
    components: { PortalDialog: Dialog, Button },
    setup: () => ({ args, open: ref(true) }),
    template: `
      <Button label="Measurements" @click="open = true" />
      <PortalDialog v-bind="args" v-model:open="open" :modal="false" position="top-right" size="s" title="Measurements" subtitle="" primary-label="" cancel-label="">
        <p class="type-body" style="margin: 0">Wall 2.4 mm · Mass 1.24 kg</p>
      </PortalDialog>`,
  }),
};

// A dynamic dialog: Dialog at its root, "close" with the result.
const SelectPart = defineComponent({
  components: { PortalDialog: Dialog },
  emits: ["close"],
  setup: () => ({ parts: ["INL-0420", "INL-0421", "INL-0422"], chosen: ref("INL-0421") }),
  template: `
    <PortalDialog title="Select part" size="s" primary-label="Select" cancel-label="Cancel" @primary="$emit('close', chosen)">
      <div role="radiogroup" aria-label="Part" style="display: grid; gap: var(--space-2)">
        <label v-for="part in parts" :key="part" class="type-body"><input v-model="chosen" type="radio" :value="part" /> {{ part }}</label>
      </div>
    </PortalDialog>`,
});

/** Opened from code (useDialog): one host per app, one at a time; the action gets the value, or nothing on ×. */
export const Dynamic: Story = {
  render: () => ({
    components: { Button },
    setup: () => {
      const toast = useToast();
      const pick = async () => {
        const part = await openDialog<string>(SelectPart);
        toast.show({ summary: part ? `Picked ${part}` : "Nothing picked", severity: "info" });
      };
      return { pick };
    },
    template: `<Button label="Pick a part" icon="search" @click="pick" />`,
  }),
};
