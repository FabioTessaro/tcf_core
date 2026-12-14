import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import Button from "./Button.vue";

const meta = {
  title: "Primitives/Button",
  component: Button,
  tags: ["autodocs"],
  args: {
    label: "Release",
    severity: "primary",
    fill: "solid",
    size: "m",
    shape: "square",
    iconOnly: false,
    disabled: false,
    loading: false,
    raised: false,
    fullWidth: false,
  },
  argTypes: {
    severity: {
      control: "inline-radio",
      options: ["primary", "secondary", "success", "warning", "danger", "contrast"],
    },
    fill: { control: "inline-radio", options: ["solid", "outlined", "text", "subtle", "link"] },
    size: { control: "inline-radio", options: ["s", "m", "l"] },
    shape: { control: "inline-radio", options: ["square", "slanted"] },
    iconPosition: { control: "inline-radio", options: ["start", "end", "top"] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const severities = ["primary", "secondary", "success", "warning", "danger", "contrast"];
const labels = ["Release", "Export", "Accept", "Hold", "Delete", "Open"];

/** Six severities × solid, outlined, text and subtle. One solid button per area; primary carries the 10° cut. */
export const SeverityAndFill: Story = {
  render: () => ({
    components: { Button },
    setup: () => ({ severities, labels, fills: ["solid", "outlined", "text", "subtle"] }),
    template: `
      <div style="display: grid; grid-template-columns: repeat(6, max-content); gap: var(--space-4) var(--space-5); align-items: center">
        <template v-for="fill in fills" :key="fill">
          <Button v-for="(severity, i) in severities" :key="severity + fill" :label="labels[i]" :severity="severity" :fill="fill" />
        </template>
      </div>`,
  }),
};

/** Rest, disabled with a reason (focus it: the tooltip says why), loading, success (click), link. Hover and press with the pointer. */
export const States: Story = {
  render: () => ({
    components: { Button },
    setup: () => {
      const releasing = ref(false);
      const released = ref(false);
      const release = () => {
        releasing.value = true;
        setTimeout(() => {
          releasing.value = false;
          released.value = true;
        }, 1200);
      };
      return { releasing, released, release };
    },
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: var(--space-3); align-items: center">
        <Button label="Release" severity="primary" fill="solid" loading-label="Releasing…" success-label="Released"
          :loading="releasing" v-model:success="released" @click="release" />
        <Button label="Delete" severity="danger" fill="solid" loading loading-label="Deleting…" />
        <Button label="Export" loading loading-label="Exporting" />
        <Button label="Export" disabled disabled-reason="Select parts to export" />
        <Button label="Edit" fill="text" severity="primary" disabled />
        <Button label="Open drawing" fill="link" href="#drawing" />
      </div>`,
  }),
};

/** Small 28, default 36 (follows density), large 44; icons lead, trail or sit on top; icon-only buttons are square and named by a tooltip. */
export const SizesAndIcons: Story = {
  render: () => ({
    components: { Button },
    template: `
      <div style="display: grid; gap: var(--space-4)">
        <div style="display: flex; gap: var(--space-3); align-items: center">
          <Button label="Export" size="s" icon="download" />
          <Button label="Export" icon="download" />
          <Button label="Export" size="l" icon="download" />
          <Button label="Next" icon="arrow_forward" icon-position="end" severity="primary" fill="solid" />
          <Button label="Open viewer" icon="open_in_new" icon-position="end" fill="text" />
          <Button label="Scan" icon="search" icon-position="top" fill="text" />
        </div>
        <div style="display: flex; gap: var(--space-3); align-items: center">
          <Button label="More actions" icon="more_vert" icon-only size="s" fill="text" />
          <Button label="Close" icon="close" icon-only fill="text" />
          <Button label="Add" icon="add" icon-only size="l" severity="primary" fill="solid" />
          <Button label="More actions" icon="more_vert" icon-only />
          <Button label="Add" icon="add" icon-only severity="primary" fill="solid" shape="slanted" />
          <Button label="More actions" icon="more_vert" icon-only fill="text" shape="slanted" />
          <Button label="Save" icon="save" icon-only :shortcut="['mod', 'S']" />
        </div>
        <div style="display: flex; gap: var(--space-3); align-items: center">
          <Button label="Release" severity="primary" fill="solid" shape="slanted" />
          <Button label="Export" fill="outlined" shape="slanted" />
          <Button label="Share" fill="text" shape="slanted" />
        </div>
        <div style="max-width: 22rem"><Button label="Release revision" severity="primary" fill="solid" size="l" full-width /></div>
      </div>`,
  }),
};

/** A count or a dot, part of the name ("Reviews, 3 pending"); on icon-only buttons on the corner. */
export const Badges: Story = {
  render: () => ({
    components: { Button },
    template: `
      <div style="display: grid; gap: var(--space-5)">
        <div style="display: flex; gap: var(--space-3); align-items: center">
          <Button label="Inbox" :badge="12" />
          <Button label="Inbox" :badge="12" fill="text" severity="primary" />
          <Button label="Inbox" :badge="12" severity="primary" fill="solid" />
          <Button label="Alerts" :badge="120" />
          <Button label="Changes" badge />
          <Button label="Reviews" :badge="3" badge-label="3 pending" severity="contrast" fill="solid" />
        </div>
        <div style="display: flex; gap: var(--space-5); align-items: center">
          <Button label="Notifications" icon="notifications" icon-only badge />
          <Button label="Inbox" icon="inbox" icon-only :badge="4" fill="text" />
          <Button label="Inbox" icon="inbox" icon-only :badge="4" severity="primary" fill="solid" />
        </div>
      </div>`,
  }),
};

/** Raised: only over moving content (a canvas, a map); shadow 1 at rest, 2 while pressed. */
export const Raised: Story = {
  render: () => ({
    components: { Button },
    template: `
      <div style="position: relative; height: 14rem; background: repeating-linear-gradient(45deg, var(--color-surface-2) 0 var(--space-3), var(--color-surface) var(--space-3) var(--space-6))">
        <div style="position: absolute; right: var(--space-4); bottom: var(--space-4); display: flex; gap: var(--space-2)">
          <Button label="Layers" icon="tune" icon-only raised severity="secondary" fill="solid" />
          <Button label="Add part" icon="add" raised severity="primary" fill="solid" />
        </div>
      </div>`,
  }),
};
