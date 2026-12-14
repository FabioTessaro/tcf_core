import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { defineComponent, h } from "vue";

import type { StatusRule } from "./StatusIndicator.types";
import StatusIndicator from "./StatusIndicator.vue";

const rules: StatusRule[] = [
  { when: "draft", label: "Draft", tone: "neutral" },
  { when: "review", label: "In review", tone: "info" },
  { when: "released", label: "Released", tone: "success" },
  { when: ["hold", "blocked"], label: "On hold", tone: "warning" },
  { when: "rejected", label: "Rejected", tone: "danger" },
  { when: "otherwise", label: "Unknown", tone: "neutral" },
];

const meta = {
  title: "Data/StatusIndicator",
  component: StatusIndicator,
  tags: ["autodocs"],
  args: { value: "review", rules, template: "bar" },
  argTypes: {
    value: {
      control: "inline-radio",
      options: ["draft", "review", "released", "hold", "rejected", "x"],
    },
    template: { control: "inline-radio", options: ["bar", "dot", "icon", "tag"] },
  },
} satisfies Meta<typeof StatusIndicator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** The four built-in templates for the five tones. */
export const Templates: Story = {
  render: () => ({
    components: { StatusIndicator },
    setup: () => ({
      rules,
      values: ["draft", "review", "released", "hold", "rejected"],
      templates: ["bar", "dot", "tag"] as const,
      iconRules: [
        { when: "draft", label: "Draft", tone: "neutral", template: "icon", icon: "edit" },
        { when: "review", label: "In review", tone: "info", template: "icon", icon: "info" },
        {
          when: "released",
          label: "Released",
          tone: "success",
          template: "icon",
          icon: "check_circle",
        },
        { when: "hold", label: "On hold", tone: "warning", template: "icon", icon: "warning" },
        { when: "rejected", label: "Rejected", tone: "danger", template: "icon", icon: "error" },
      ],
    }),
    template: `
      <div style="display: grid; grid-template-columns: repeat(4, max-content); gap: var(--space-3) var(--space-6)">
        <template v-for="value in values" :key="value">
          <StatusIndicator v-for="t in templates" :key="t" :value="value" :rules="rules" :template="t" />
          <StatusIndicator :value="value" :rules="iconRules" />
        </template>
      </div>`,
  }),
};

/** Rules on the record, custom colours and a custom template. */
export const Configured: Story = {
  render: () => ({
    components: { StatusIndicator },
    setup: () => ({
      rules: [
        {
          when: (_v: unknown, r?: Record<string, unknown>) => r?.["overdue"] === true,
          label: "Overdue",
          tone: "danger",
        },
        { when: "printing", label: "Printing", color: "light-dark(#6b3fa0, #c4a8f0)" },
        { when: "otherwise", label: "Queued", tone: "neutral" },
      ] as StatusRule[],
      Underlined: defineComponent({
        props: { label: { type: String, required: true }, color: { type: String, required: true } },
        setup: (props) => () =>
          h(
            "span",
            {
              class: "type-caption",
              style: { borderBottom: `var(--line-select) solid ${props.color}` },
            },
            props.label,
          ),
      }),
    }),
    template: `
      <div style="display: grid; gap: var(--space-3)">
        <StatusIndicator value="queued" :record="{ overdue: true }" :rules="rules" />
        <StatusIndicator value="printing" :rules="rules" />
        <StatusIndicator value="printing" :rules="rules" template="tag" />
        <StatusIndicator value="queued" :rules="rules" :template="Underlined" />
      </div>`,
  }),
};
