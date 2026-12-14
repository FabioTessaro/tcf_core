import type { Meta, StoryObj } from "@storybook/vue3-vite";

import type { TimelineEvent } from "./Timeline.types";
import Timeline from "./Timeline.vue";

const events: TimelineEvent[] = [
  { key: "a", title: "Rev A drafted", date: "12 Sep", state: "done", subtitle: "G. Verdi" },
  {
    key: "b",
    title: "Simulation passed",
    date: "28 Sep",
    state: "done",
    subtitle: "Solver run 14",
  },
  { key: "c", title: "Rev C in review", date: "Today", state: "current", subtitle: "M. Rossi" },
  {
    key: "d",
    title: "Release to suppliers",
    date: "2 Dec",
    state: "upcoming",
    subtitle: "planned",
  },
];
const short: TimelineEvent[] = [
  { key: "a", title: "Drafted", date: "12 Sep", state: "done" },
  { key: "b", title: "Simulated", date: "28 Sep", state: "done" },
  { key: "c", title: "In review", date: "Today", state: "current" },
  { key: "d", title: "Release", date: "2 Dec", state: "upcoming" },
];

const meta = {
  title: "Data/Timeline",
  component: Timeline,
  tags: ["autodocs"],
  args: { events, ariaLabel: "Release history" },
  render: (args) => ({
    components: { Timeline },
    setup: () => ({ args }),
    template: `<div style="max-width: 26rem; padding: 16px; background: var(--color-surface)"><Timeline v-bind="args" /></div>`,
  }),
} satisfies Meta<typeof Timeline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Content right of the line; the marker is filled for done, ringed for current, outlined ahead. */
export const VerticalLeft: Story = {};

export const VerticalRight: Story = { args: { layout: "right" } };

export const Alternate: Story = { args: { layout: "alternate" } };

/** Dates flipped to the left. */
export const Opposite: Story = { args: { layout: "opposite" } };

/** Up to six milestones. */
export const Horizontal: Story = { args: { layout: "horizontal", events: short } };

export const HorizontalAlternate: Story = {
  args: { layout: "horizontal-alternate", events: short },
};

/** A failed step. */
export const Failed: Story = {
  args: {
    events: [
      { key: "a", title: "Rev A drafted", date: "12 Sep", state: "done" },
      { key: "b", title: "Simulation failed", date: "28 Sep", state: "failed" },
      { key: "c", title: "Rework", date: "Today", state: "current" },
    ],
  },
};

/** Events are buttons; Enter opens detail in place. Phones can open it in a sheet. */
export const Interactive: Story = {
  args: { interactive: true, earlier: 1, detailSheet: true },
  render: (args) => ({
    components: { Timeline },
    setup: () => ({ args }),
    template: `<div :style="{ maxWidth: args.layout === 'left' || args.layout === 'right' || !args.layout ? '22rem' : '44rem', padding: '16px', background: 'var(--color-surface)' }">
      <Timeline v-bind="args">
        <template #detail="{ event }">
          <dl style="display: grid; grid-template-columns: auto 1fr; gap: 4px 16px; margin: 0">
            <dt style="color: var(--color-ink-muted)">Reviewer</dt><dd style="margin: 0">L. Bianchi</dd>
            <dt style="color: var(--color-ink-muted)">Change</dt><dd style="margin: 0">{{ event.title }}</dd>
          </dl>
        </template>
      </Timeline></div>`,
  }),
};

/** Interactive, alternating sides: each event opens on its own side. */
export const InteractiveAlternate: Story = {
  args: { interactive: true, layout: "alternate" },
  render: Interactive.render,
};

/** Interactive milestones: the dates stay above the line, the titles open below. */
export const InteractiveHorizontal: Story = {
  args: { interactive: true, layout: "horizontal", events: short },
  render: Interactive.render,
};

/** Interactive, alternating milestones. */
export const InteractiveHorizontalAlternate: Story = {
  args: { interactive: true, layout: "horizontal-alternate", events: short },
  render: Interactive.render,
};
