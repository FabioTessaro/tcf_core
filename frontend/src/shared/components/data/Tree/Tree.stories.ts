import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { applyMove, type TreeMove } from "./tree-model";
import type { TreeKey, TreeNode } from "./Tree.types";
import Tree from "./Tree.vue";

const part = (code: string): TreeNode => ({ key: code, label: code, icon: "view_in_ar" });

const parts: TreeNode[] = [
  {
    key: "intake",
    label: "Intake",
    children: [
      { key: "plenum", label: "Plenum", children: [part("INL-0420"), part("INL-0425")] },
      { key: "runners", label: "Runners", children: [part("INL-0431"), part("INL-0432")] },
    ],
  },
  { key: "exhaust", label: "Exhaust", children: [part("EXH-0412"), part("EXH-0118")] },
  { key: "brakes", label: "Brakes", children: [part("BRK-0207")] },
];

const meta = {
  title: "Data/Tree",
  component: Tree,
  tags: ["autodocs"],
  args: { nodes: parts, ariaLabel: "Parts", expanded: ["intake", "plenum"] },
  render: (args) => ({
    components: { Tree },
    setup: () => ({ args, selection: ref<TreeKey | TreeKey[] | null>("INL-0420") }),
    template: `<div style="max-width: 18rem; border: 1px solid var(--color-line)"><Tree v-bind="args" v-model:selection="selection" /></div>`,
  }),
} satisfies Meta<typeof Tree>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Click the chevron to open, the label to select; double-click opens and selects. */
export const SingleSelection: Story = {};

/** Guide lines along each level (desktop). */
export const Guides: Story = { args: { guides: true } };

/** Parents show partial; checking a parent checks its children. */
export const Checkboxes: Story = {
  args: { selectionMode: "checkbox" },
  render: (args) => ({
    components: { Tree },
    setup: () => ({ args, selection: ref<TreeKey[]>(["INL-0420", "INL-0425"]) }),
    template: `<div style="max-width: 18rem; border: 1px solid var(--color-line)"><Tree v-bind="args" v-model:selection="selection" /></div>`,
  }),
};

/** Children load on opening (a spinner after 200 ms); Heat shields fails, then Retry works. */
export const LazyLoading: Story = {
  args: {
    expanded: [],
    nodes: [
      { key: "exhaust", label: "Exhaust", leaf: false },
      { key: "heat", label: "Heat shields", leaf: false },
    ],
  },
  render: (args) => ({
    components: { Tree },
    setup: () => {
      let attempts = 0;
      const load = (node: TreeNode) =>
        new Promise<TreeNode[]>((resolve, reject) =>
          setTimeout(() => {
            if (node.key === "heat" && attempts++ === 0) reject(new Error("offline"));
            else
              resolve([
                { key: `${node.key}-m`, label: "Manifolds", leaf: false },
                part(`${String(node.key).toUpperCase()}-0112`),
              ]);
          }, 1200),
        );
      return { args, load, selection: ref(null) };
    },
    template: `<div style="max-width: 18rem; border: 1px solid var(--color-line)"><Tree v-bind="args" :load="load" v-model:selection="selection" /></div>`,
  }),
};

/** Matches keep their parents open. */
export const Filter: Story = { args: { filter: true, expanded: [] } };

/** Drag a row: onto a folder moves it inside; between rows keeps the level. */
export const DragAndDrop: Story = {
  args: { draggable: true },
  render: (args) => ({
    components: { Tree },
    setup: () => {
      const nodes = ref(parts);
      const onMove = (move: TreeMove) => (nodes.value = applyMove(nodes.value, move));
      return { args, nodes, onMove, selection: ref(null) };
    },
    template: `<div style="max-width: 18rem; border: 1px solid var(--color-line)"><Tree v-bind="args" :nodes="nodes" v-model:selection="selection" @move="onMove" /></div>`,
  }),
};

/** 3,000 rows: drawn by the virtual scroller. */
export const Large: Story = {
  args: {
    expanded: Array.from({ length: 60 }, (_, index) => `g${index}`),
    maxHeight: "24rem",
    nodes: Array.from({ length: 60 }, (_, group) => ({
      key: `g${group}`,
      label: `Assembly ${group + 1}`,
      children: Array.from({ length: 50 }, (_, index) => part(`ASM-${group + 1}-${index + 1}`)),
    })),
  },
};
