import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import type { OrgNode } from "./OrgChart.types";
import OrgChart from "./OrgChart.vue";

const company: OrgNode[] = [
  {
    key: "conti",
    name: "A. Conti",
    detail: "Managing director",
    children: [
      {
        key: "rossi",
        name: "M. Rossi",
        detail: "Head of design",
        children: [
          { key: "inlet", kind: "team", name: "Inlet", detail: "Team · 6", count: 6 },
          { key: "exhaust", kind: "team", name: "Exhaust", detail: "Team · 4", count: 4 },
        ],
      },
      {
        key: "bianchi",
        name: "L. Bianchi",
        detail: "Head of production",
        children: [
          { key: "print", kind: "team", name: "Print", detail: "Team · 3", count: 3 },
          { key: "post", kind: "team", name: "Post", detail: "Team · 2", count: 2 },
        ],
      },
      { key: "neri", name: "S. Neri", detail: "Quality" },
    ],
  },
];

const meta = {
  title: "Data/OrgChart",
  component: OrgChart,
  tags: ["autodocs"],
  args: { nodes: company, ariaLabel: "Organisation", expanded: ["conti", "rossi"] },
  render: (args) => ({
    components: { OrgChart },
    setup: () => ({ args, selection: ref<string | number>("rossi") }),
    template: `<OrgChart v-bind="args" v-model:selection="selection" />`,
  }),
} satisfies Meta<typeof OrgChart>;

export default meta;
type Story = StoryObj<typeof meta>;

/** L. Bianchi is collapsed: the toggle shows the 5 people under them. */
export const Default: Story = {};

/** Everything open. */
export const Expanded: Story = { args: { expanded: undefined } };

/** No toggles, no selection: a static chart. */
export const Static: Story = {
  args: { expanded: undefined, collapsible: false, selectable: false },
};

/**
 * A wide level drawn as a column: Operations has `stack`, so the heads are
 * listed under them on a spine instead of in a row.
 */
export const Stacked: Story = {
  args: {
    expanded: ["ops"],
    nodes: [
      {
        key: "ops",
        name: "Operations",
        kind: "label",
        stack: true,
        children: [
          { key: "a", name: "M. Rossi", detail: "Design" },
          { key: "b", name: "L. Bianchi", detail: "Production" },
          { key: "c", name: "S. Neri", detail: "Quality" },
          { key: "d", name: "G. Verdi", detail: "Logistics" },
          { key: "e", name: "A. Weber", detail: "Purchasing" },
        ],
      },
    ],
  },
};

/** Levels load when opened (800 ms here): the toggle spins. */
export const Lazy: Story = {
  args: {
    expanded: [],
    nodes: [{ key: "root", name: "A. Conti", detail: "Managing director", leaf: false, count: 24 }],
    load: (node: OrgNode) =>
      new Promise<OrgNode[]>((resolve) =>
        setTimeout(
          () =>
            resolve(
              ["Design", "Production", "Quality"].map((area, index) => ({
                key: `${node.key}-${index}`,
                name: `${area} lead`,
                detail: area,
                leaf: false,
                count: 6,
              })),
            ),
          800,
        ),
      ),
  },
};

/** Any compact content through the node slot. */
export const CustomNode: Story = {
  args: {
    expanded: undefined,
    nodes: [
      {
        key: "plant",
        name: "Plant · Modena",
        kind: "label",
        children: [
          { key: "line1", name: "Line 1", kind: "label" },
          { key: "line2", name: "Line 2", kind: "label" },
        ],
      },
    ],
  },
  render: (args) => ({
    components: { OrgChart },
    setup: () => ({ args }),
    template: `<OrgChart v-bind="args">
      <template #node="{ node }">
        <span style="display: grid; gap: 4px"><strong>{{ node.name }}</strong><span class="mono">82 %</span></span>
      </template>
    </OrgChart>`,
  }),
};
