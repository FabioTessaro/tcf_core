import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import type { TreeKey, TreeNode } from "@shared/components/data/Tree";

import TreeSelect from "./TreeSelect.vue";

const systems: TreeNode[] = [
  {
    key: "intake",
    label: "Intake",
    children: [
      {
        key: "plenum",
        label: "Plenum",
        children: [
          { key: "0420", label: "INL-0420" },
          { key: "0425", label: "INL-0425" },
        ],
      },
      { key: "runners", label: "Runners", children: [{ key: "0431", label: "INL-0431" }] },
    ],
  },
  {
    key: "exhaust",
    label: "Exhaust",
    children: [
      { key: "manifold", label: "Manifold" },
      { key: "heat", label: "Heat shields" },
    ],
  },
  { key: "brakes", label: "Brakes", children: [{ key: "calipers", label: "Calipers" }] },
];

const meta = {
  title: "Forms/TreeSelect",
  component: TreeSelect,
  tags: ["autodocs"],
  args: { ariaLabel: "System", nodes: systems, placeholder: "Choose a system" },
  render: (args) => ({
    components: { TreeSelect },
    setup: () => ({ args, value: ref<TreeKey | TreeKey[] | null>(null) }),
    template: `<div style="max-width: 20rem"><TreeSelect v-bind="args" v-model="value" /></div>`,
  }),
} satisfies Meta<typeof TreeSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Any level can be chosen; the branch stays in view. */
export const Single: Story = {};

/** Checkboxes: a parent checks its children; the field names the highest fully selected node. */
export const Multiple: Story = {
  args: { multiple: true, clearable: true },
  render: (args) => ({
    components: { TreeSelect },
    setup: () => ({ args, value: ref<TreeKey[]>(["0420", "0425"]) }),
    template: `<div style="max-width: 20rem"><TreeSelect v-bind="args" v-model="value" /></div>`,
  }),
};

/** Leaves only: a parent opens instead of being chosen. */
export const LeavesSingle: Story = { args: { selectable: "leaves" } };

/** Leaves only, several: checking a parent checks its leaves; the field lists the leaves. */
export const LeavesMultiple: Story = {
  args: { multiple: true, clearable: true, selectable: "leaves" },
  render: (args) => ({
    components: { TreeSelect },
    setup: () => ({ args, value: ref<TreeKey[]>(["0420", "0425"]) }),
    template: `<div style="max-width: 20rem"><TreeSelect v-bind="args" v-model="value" /><p>{{ value }}</p></div>`,
  }),
};

/** Children load on opening, a spinner in place of the chevron. */
export const LazyLoading: Story = {
  args: {
    nodes: [
      { key: "intake", label: "Intake", leaf: false },
      { key: "exhaust", label: "Exhaust", leaf: false },
    ],
    load: (node: TreeNode) =>
      new Promise<TreeNode[]>((resolve) =>
        setTimeout(
          () =>
            resolve([
              { key: `${node.key}-a`, label: `${node.label} A` },
              { key: `${node.key}-b`, label: `${node.label} B` },
            ]),
          1000,
        ),
      ),
  },
};

/** The subtle variant: a bottom line only. */
export const Subtle: Story = { args: { variant: "subtle" } };

/** Disabled and invalid. */
export const States: Story = {
  render: (args) => ({
    components: { TreeSelect },
    setup: () => ({ args }),
    template: `<div style="display: grid; gap: 16px; max-width: 20rem">
      <TreeSelect v-bind="args" aria-label="Disabled" disabled :model-value="'plenum'" />
      <TreeSelect v-bind="args" aria-label="Invalid" invalid :model-value="null" />
    </div>`,
  }),
};
