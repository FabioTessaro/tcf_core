import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import Tabs from "./Tabs.vue";

const tabs = [
  { value: "overview", label: "Overview", icon: "dashboard" },
  { value: "revisions", label: "Revisions", icon: "history", count: 3 },
  { value: "drawings", label: "Drawings", icon: "draft" },
  { value: "suppliers", label: "Suppliers", icon: "local_shipping" },
  { value: "quality", label: "Quality", icon: "flag", disabled: true },
] as const;

const meta = {
  title: "Layout/Tabs",
  component: Tabs,
  tags: ["autodocs"],
  args: {
    tabs: [...tabs],
    label: "Part",
    variant: "line",
    orientation: "horizontal",
    overflow: "scroll",
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["line", "contained"] },
    orientation: { control: "inline-radio", options: ["horizontal", "vertical"] },
    overflow: { control: "inline-radio", options: ["scroll", "more"] },
  },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

const render: Story["render"] = (args) => ({
  components: { Tabs },
  setup: () => ({ args, value: ref("overview") }),
  template: `
    <Tabs v-bind="args" v-model="value">
      <template #panel="{ tab }"><p class="type-body">{{ tab.label }} of TCF-INL-0420.</p></template>
    </Tabs>`,
});

/** Arrows move and activate; the indicator slides. On phones a swipe changes tab. */
export const Line: Story = { render };

export const Contained: Story = { args: { variant: "contained" }, render };

/** Vertical: a list on phones. */
export const Vertical: Story = { args: { orientation: "vertical" }, render };

/** Tabs that don't fit fold into More. */
export const Overflow: Story = {
  args: {
    overflow: "more",
    tabs: Array.from({ length: 12 }, (_, i) => ({ value: `t${i}`, label: `Operation ${i + 10}` })),
  },
  render: (args) => ({
    components: { Tabs },
    setup: () => ({ args, value: ref("t0") }),
    template: `
      <div style="max-width: 32rem">
        <Tabs v-bind="args" v-model="value">
          <template #panel="{ tab }"><p class="type-body">{{ tab.label }}</p></template>
        </Tabs>
      </div>`,
  }),
};
