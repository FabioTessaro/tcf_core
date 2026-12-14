import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { Button } from "@shared/components/primitives";

import Drawer from "./Drawer.vue";

const meta = {
  title: "Overlays/Drawer",
  component: Drawer,
  tags: ["autodocs"],
  args: { open: false, title: "Filters", position: "right", size: "m", mode: "modal" },
  // The page fills the canvas, so every mode comes in from the same edge: a
  // modal drawer covers the viewport, and push and slide move the page that
  // fills it. In the docs each story is its own frame.
  parameters: { layout: "fullscreen", docs: { story: { inline: false, height: "26rem" } } },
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

const page = `
  <template #page>
    <div style="padding: var(--space-4)">
      <Button label="Details" icon="filter_list" @click="open = !open" />
      <table class="type-cell" style="width: 100%; margin-top: var(--space-3); border-collapse: collapse">
        <tr v-for="n in 8" :key="n" style="border-bottom: var(--line-hair) solid var(--color-line)">
          <td style="padding: var(--space-2)">TCF-INL-04{{ 20 + n }}</td><td>Plenum</td><td>Rev C</td><td>AlSi10Mg</td>
        </tr>
      </table>
    </div>
  </template>`;

// One page for every mode, so the mode control switches between them: push
// and slide need the page (the page slot) to move it.
const render: Story["render"] = (args) => ({
  components: { Drawer, Button },
  setup: () => ({ args, open: ref(args.mode !== "modal") }),
  template: `
    <div style="height: 100vh">
      <Drawer v-bind="args" v-model:open="open">
        ${filters}
        ${page}
        <template #footer>
          <Button label="Clear" fill="text" @click="open = false" />
          <Button label="Apply" severity="primary" fill="solid" @click="open = false" />
        </template>
      </Drawer>
    </div>`,
});

/** Modal, from the right over a scrim: Escape, × or the scrim close it. On phones: a bottom sheet. */
export const Modal: Story = { render };

/** Push: the page shrinks to keep everything in view; the drawer stays open until ×. */
export const Push: Story = { args: { mode: "push", size: "s" }, render };

/** Slide: the page keeps its width and moves out to the left. */
export const Slide: Story = { args: { mode: "slide", size: "s" }, render };
