import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { Avatar } from "../Avatar";
import { Icon } from "../Icon";
import Badge from "./Badge.vue";

const meta = {
  title: "Primitives/Badge",
  component: Badge,
  tags: ["autodocs"],
  args: { kind: "count", count: 4, max: 99 },
  argTypes: {
    kind: { control: "inline-radio", options: ["dot", "count"] },
    tone: { control: "inline-radio", options: ["neutral", "accent", "danger", "on-solid"] },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Neutral by default, accent for the current item, danger for what needs action. */
export const Tones: Story = {
  render: () => ({
    components: { Badge },
    template: `
      <div class="type-body" style="display: grid; gap: var(--space-3)">
        <span style="display: flex; gap: var(--space-2); align-items: center">Drafts <Badge :count="12" /></span>
        <span style="display: flex; gap: var(--space-2); align-items: center">Reviews <Badge :count="3" tone="accent" /></span>
        <span style="display: flex; gap: var(--space-2); align-items: center">Failed tests <Badge :count="2" tone="danger" /></span>
        <span style="display: inline-flex; gap: var(--space-2); align-items: center; padding: var(--space-2) var(--space-4); background: var(--color-accent); color: var(--color-on-accent)">
          Inbox <Badge :count="5" tone="on-solid" />
        </span>
        <span style="display: flex; gap: var(--space-2); align-items: center">Caps at 99+ <Badge :count="250" /></span>
      </div>`,
  }),
};

/** On the corner of an icon or avatar, ringed by the surface. */
export const Overlay: Story = {
  render: () => ({
    components: { Badge, Icon, Avatar },
    template: `
      <div style="display: flex; gap: var(--space-6); align-items: center">
        <Badge :count="4" label="Notifications, 4 new"><Icon name="notifications" size="xl" /></Badge>
        <Badge :count="120" label="120 new"><Icon name="notifications" size="xl" /></Badge>
        <Badge kind="dot" label="New activity"><Icon name="notifications" size="xl" /></Badge>
        <Badge kind="dot" label="New messages"><Avatar name="Anna Weber" size="l" /></Badge>
      </div>`,
  }),
};

export const Dot: Story = {
  render: () => ({
    components: { Badge },
    template: `
      <div class="type-body" style="display: flex; gap: var(--space-5); align-items: center">
        <span style="display: flex; gap: var(--space-2); align-items: center"><Badge kind="dot" /> Neutral</span>
        <span style="display: flex; gap: var(--space-2); align-items: center"><Badge kind="dot" tone="accent" /> Accent</span>
        <span style="display: flex; gap: var(--space-2); align-items: center"><Badge kind="dot" tone="danger" /> Danger</span>
      </div>`,
  }),
};
