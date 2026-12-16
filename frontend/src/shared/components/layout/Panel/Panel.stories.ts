import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { Button } from "@shared/components/primitives";

import Panel from "./Panel.vue";

const meta = {
  title: "Layout/Panel",
  component: Panel,
  tags: ["autodocs"],
  args: {
    title: "Revisions",
    icon: "history",
    count: 3,
    collapsible: true,
    collapsed: false,
    subtle: false,
    summary: "Rev C released 3 Dec",
    actions: [
      { label: "Add revision", icon: "add" },
      { label: "Compare", icon: "view_list" },
      { label: "Export", icon: "download" },
      { label: "Settings", icon: "settings" },
    ],
  },
} satisfies Meta<typeof Panel>;

export default meta;
type Story = StoryObj<typeof meta>;

const body = `
  <ul class="type-body" style="margin: 0; padding-left: var(--space-4)">
    <li>Rev C · Released</li><li>Rev B · Superseded</li><li>Rev A · Superseded</li>
  </ul>`;

/** A titled box: up to three actions (one on phones), the rest in More; collapses to its summary. */
export const Default: Story = {
  render: (args) => ({
    components: { Panel, Button },
    setup: () => ({ args }),
    template: `
      <Panel v-bind="args">
        ${body}
        <template #footer><Button label="View all" fill="text" /></template>
      </Panel>`,
  }),
};

/** Remembers whether it is collapsed (usePreference: on the account; in Storybook on this device). */
export const Persisted: Story = {
  args: { persist: "tcf_core.stories.revisions", actions: [] },
  render: Default.render,
};

/** Subtle: no box, for panels inside a card or a drawer. */
export const Subtle: Story = {
  args: { subtle: true, collapsible: false, actions: [] },
  render: Default.render,
};
