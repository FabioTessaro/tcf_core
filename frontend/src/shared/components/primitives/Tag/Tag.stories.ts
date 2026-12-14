import type { Meta, StoryObj } from "@storybook/vue3-vite";

import Tag from "./Tag.vue";

const meta = {
  title: "Primitives/Tag",
  component: Tag,
  tags: ["autodocs"],
  args: { label: "AlSi10Mg", fill: "neutral", cut: false },
  argTypes: {
    fill: {
      control: "inline-radio",
      options: ["neutral", "accent", "success", "warning", "danger", "contrast"],
    },
  },
} satisfies Meta<typeof Tag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Severity only for facts that matter: certificates, export control. */
export const Fills: Story = {
  render: () => ({
    components: { Tag },
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: var(--space-2)">
        <Tag label="AlSi10Mg" />
        <Tag label="Rev C" fill="accent" />
        <Tag label="ISO 9001" fill="success" />
        <Tag label="Expires soon" fill="warning" />
        <Tag label="Export control" fill="danger" />
        <Tag label="Prototype" fill="contrast" />
      </div>`,
  }),
};

/** One leading icon supporting the word: a name, the severity's own, or a rule. */
export const Icons: Story = {
  render: () => ({
    components: { Tag },
    setup: () => ({
      rules: [
        { match: /^ISO/, icon: "check_circle" },
        { match: ["Ti6Al4V", "Inconel 718"], icon: "info" },
      ],
    }),
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: var(--space-2)">
        <Tag label="Drawings" icon="folder" />
        <Tag label="ISO 9001" fill="success" icon="auto" />
        <Tag label="Near limit" fill="warning" icon="auto" />
        <Tag label="Export control" fill="danger" icon="auto" />
        <Tag label="ISO 14001" :icon-rules="rules" />
        <Tag label="Ti6Al4V" fill="accent" :icon-rules="rules" />
      </div>`,
  }),
};

/** Ink, uppercase, the 10° cut on its right end; never an icon. */
export const Cut: Story = {
  render: () => ({
    components: { Tag },
    template: `
      <div style="display: flex; gap: var(--space-2)">
        <Tag label="New" cut />
        <Tag label="Rev C" cut />
        <Tag label="Confidential" cut />
      </div>`,
  }),
};
