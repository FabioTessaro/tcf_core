import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { Button } from "@shared/components/primitives";

import Drawer from "./Drawer.vue";

const meta = {
  title: "Overlays/Drawer",
  component: Drawer,
  tags: ["autodocs"],
  args: { open: false, title: "Filters", position: "right", size: "m", mode: "modal" },
  argTypes: {
    position: { control: "inline-radio", options: ["right", "left"] },
    size: { control: "inline-radio", options: ["s", "m", "l"] },
    mode: { control: "inline-radio", options: ["modal", "push", "slide"] },
  },
} satisfies Meta<typeof Drawer>;

export default meta;
type Story = StoryObj<typeof meta>;

const filters = `
  <div style="display: grid; gap: var(--space-3)">
    <label class="type-field-label" for="status">Status</label>
    <input id="status" class="type-input" value="Released" />
    <label class="type-field-label" for="owner">Owner</label>
    <input id="owner" class="type-input" value="Anyone" />
  </div>`;

/** Modal, from the right over a scrim: Escape, × or the scrim close it. On phones: a bottom sheet. */
export const Modal: Story = {
  render: (args) => ({
    components: { Drawer, Button },
    setup: () => ({ args, open: ref(false) }),
    template: `
      <Button label="Filters" icon="filter_list" @click="open = true" />
      <Drawer v-bind="args" v-model:open="open">
        ${filters}
        <template #footer>
          <Button label="Clear" fill="text" @click="open = false" />
          <Button label="Apply" severity="primary" fill="solid" @click="open = false" />
        </template>
      </Drawer>`,
  }),
};

const page = `
  <template #page>
    <div style="padding: var(--space-4)">
      <Button label="Details" @click="open = !open" />
      <table class="type-cell" style="width: 100%; margin-top: var(--space-3); border-collapse: collapse">
        <tr v-for="n in 8" :key="n" style="border-bottom: var(--line-hair) solid var(--color-line)">
          <td style="padding: var(--space-2)">TCF-INL-04{{ 20 + n }}</td><td>Plenum</td><td>Rev C</td><td>AlSi10Mg</td>
        </tr>
      </table>
    </div>
  </template>`;

/** Push: the page shrinks to keep everything in view; the drawer stays open until ×. */
export const Push: Story = {
  render: (args) => ({
    components: { Drawer, Button },
    setup: () => ({ args, open: ref(true) }),
    template: `
      <div style="height: 22rem; border: var(--line-hair) solid var(--color-line)">
        <Drawer v-bind="args" v-model:open="open" title="Details" mode="push" size="s">
          <p class="type-body">TCF-INL-0420 · Plenum, upper</p>
          ${page}
        </Drawer>
      </div>`,
  }),
};

/** Slide: the page keeps its width and moves out to the left. */
export const Slide: Story = {
  ...Push,
  render: (args) => ({
    components: { Drawer, Button },
    setup: () => ({ args, open: ref(true) }),
    template: `
      <div style="height: 22rem; border: var(--line-hair) solid var(--color-line)">
        <Drawer v-bind="args" v-model:open="open" title="Details" mode="slide" size="s">
          <p class="type-body">TCF-INL-0420 · Plenum, upper</p>
          ${page}
        </Drawer>
      </div>`,
  }),
};
