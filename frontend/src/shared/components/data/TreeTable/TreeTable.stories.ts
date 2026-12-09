import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { Button } from "../../primitives/Button";
import type { DataTableColumn } from "../DataTable";
import type { StatusRule } from "../StatusIndicator/StatusIndicator.types";

import { applyTreeMove, type TreeTableMove } from "./tree-table-model";
import TreeTable from "./TreeTable.vue";

interface Item {
  key: string;
  name: string;
  material?: string;
  status?: "released" | "review" | "draft";
  owner?: string;
  qty: number;
  mass?: number;
  children?: Item[];
  hasChildren?: boolean;
}

const part = (code: string, mass: number, status: Item["status"], material = "AlSi10Mg"): Item => ({
  key: code,
  name: code,
  material,
  status,
  owner: "L. Bianchi",
  qty: 1,
  mass,
});

const assemblies: Item[] = [
  {
    key: "intake",
    name: "Intake system",
    status: "review",
    owner: "L. Bianchi",
    qty: 1,
    children: [
      {
        key: "plenum",
        name: "Plenum",
        material: "AlSi10Mg",
        status: "review",
        qty: 1,
        children: [part("INL-0420", 1.24, "released"), part("INL-0425", 0.98, "review")],
      },
      {
        key: "runners",
        name: "Runners",
        material: "PA12-CF",
        status: "draft",
        qty: 4,
        children: [
          part("INL-0431", 0.21, "draft", "PA12-CF"),
          part("INL-0432", 0.21, "draft", "PA12-CF"),
          part("INL-0433", 0.21, "draft", "PA12-CF"),
          part("INL-0434", 0.21, "draft", "PA12-CF"),
        ],
      },
    ],
  },
  {
    key: "exhaust",
    name: "Exhaust system",
    status: "draft",
    owner: "G. Verdi",
    qty: 1,
    children: [
      {
        key: "manifold",
        name: "Manifold, 4-1",
        material: "316L",
        status: "draft",
        qty: 1,
        children: [
          part("EXH-0410", 1.9, "draft", "316L"),
          part("EXH-0425", 0.31, "review", "316L"),
        ],
      },
      part("EXH-0440", 0.89, "released", "316L"),
    ],
  },
  {
    key: "cooling",
    name: "Cooling",
    status: "released",
    owner: "A. Weber",
    qty: 1,
    children: [
      part("COO-0101", 0.42, "released", "Ti6Al4V"),
      part("COO-0102", 0.38, "released", "Ti6Al4V"),
      part("COO-0103", 0.55, "released", "Ti6Al4V"),
      part("COO-0104", 0.29, "review", "Ti6Al4V"),
      part("COO-0105", 0.28, "released", "Ti6Al4V"),
    ],
  },
];

const rules: StatusRule[] = [
  { when: "released", label: "Released", tone: "success" },
  { when: "review", label: "In review", tone: "warning" },
  { when: "draft", label: "Draft", tone: "neutral" },
];

const columns: DataTableColumn<Item>[] = [
  { key: "name", label: "Assembly", sortable: true, filter: "text", width: 240 },
  { key: "qty", label: "Qty", type: "number", sortable: true, width: 72 },
  { key: "material", label: "Material", filter: "values" },
  {
    key: "mass",
    label: "Mass",
    unit: "kg",
    type: "number",
    decimals: 2,
    sortable: true,
    filter: "number",
    aggregate: "sum",
    card: "value",
    width: 110,
  },
  {
    key: "status",
    label: "Status",
    type: "status",
    statusRules: rules,
    filter: "values",
    filterOptions: rules.map((rule) => ({ value: String(rule.when), label: rule.label })),
    card: "status",
  },
];

/** 36 assemblies, for paging (pages count roots). */
const many: Item[] = Array.from({ length: 36 }, (_, index) => ({
  key: `a${index}`,
  name: `Assembly ${String(index + 1).padStart(2, "0")}`,
  status: (["released", "review", "draft"] as const)[index % 3],
  qty: 1,
  children: Array.from({ length: 1 + (index % 4) }, (_, child) =>
    part(
      `A${index + 1}-${child + 1}`,
      Math.round((0.2 + ((index + child) % 9) / 10) * 100) / 100,
      "draft",
    ),
  ),
}));

/** The table for items (the generic, instantiated). */
const ItemTable = TreeTable as typeof TreeTable<Item>;

const meta = {
  title: "Data/TreeTable",
  component: ItemTable,
  tags: ["autodocs"],
  args: { rows: assemblies, columns, label: "Assemblies", mobileWhen: "never", openLevel: 3 },
  render: (args) => ({
    components: { TreeTable },
    setup: () => ({ args }),
    template: `<TreeTable v-bind="args" />`,
  }),
} satisfies Meta<typeof ItemTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 10.09.1: indent, toggle and icon in the first column; parents sum their leaves; the totals row; Expand all. */
export const Basic: Story = { args: { expandTools: true, totalRow: true, openLevel: 2 } };

/** 10.09.1: grid lines, stripes. */
export const Lines: Story = {
  render: (args) => ({
    components: { TreeTable },
    setup: () => ({ args }),
    template: `<div style="display: grid; gap: 1.5rem">
      <TreeTable v-bind="args" lines="grid" />
      <TreeTable v-bind="args" lines="stripes" density="compact" />
    </div>`,
  }),
};

/** 10.09.2: cascading checkboxes; a partly selected parent is mixed. */
export const CascadeSelection: Story = {
  args: { selectionMode: "multiple", cascade: true, selection: ["INL-0420", "INL-0425"] },
  render: (args) => ({
    components: { TreeTable, Button },
    setup: () => ({ args, selection: ref(args.selection) }),
    template: `<TreeTable v-bind="args" v-model:selection="selection">
      <template #selection-actions><Button label="Export" fill="outlined" severity="secondary" /></template>
    </TreeTable>`,
  }),
};

/** 10.09.2: siblings sort among themselves (mass, high to low). */
export const Sorting: Story = { args: { sort: [{ field: "mass", order: "desc" }] } };

/** 10.09.2: a filter keeps the path to each match, muted and open; switch to matches only. */
export const Filtering: Story = {
  args: {
    filterRow: true,
    openLevel: 1,
    filters: { name: { conditions: [{ operator: "contains", value: "0425" }] } },
  },
};

/** 10.09.2: matches only: a flat list with the path under each. */
export const MatchesOnly: Story = {
  args: {
    filterMode: "matches",
    filters: { name: { conditions: [{ operator: "contains", value: "0425" }] } },
  },
};

/** 10.09.3: the tree column is locked first; the others resize, move, hide. */
export const Columns: Story = {
  args: { columnChooser: true, resizable: true, reorderable: true },
};

/** 10.09.3: pages count roots; open children do not count. */
export const Paging: Story = {
  args: {
    rows: many,
    rowsPerPage: 10,
    rowsOptions: [10, 20, 50],
    openLevel: 1,
    rootsLabel: "Assemblies",
  },
};

/** 10.09.4: cell editing, structure actions (menu, Alt + ↑ ↓, Tab while editing), drag to move. */
export const Structure: Story = {
  args: { editMode: "cell", structure: true, draggable: true, contextMenu: true, totalRow: true },
  render: (args) => ({
    components: { TreeTable },
    setup: () => {
      const rows = ref<Item[]>(structuredClone(assemblies));
      let added = 0;
      const update = (list: Item[], key: string, change: (item: Item) => Item): Item[] =>
        list.map((item) =>
          item.key === key
            ? change(item)
            : item.children
              ? { ...item, children: update(item.children, key, change) }
              : item,
        );
      const remove = (list: Item[], key: string): Item[] =>
        list
          .filter((item) => item.key !== key)
          .map((item) =>
            item.children ? { ...item, children: remove(item.children, key) } : item,
          );
      return {
        args,
        rows,
        onMove: (move: TreeTableMove<Item>) => (rows.value = applyTreeMove(rows.value, move)),
        onAdd: (parent: Item) => {
          added += 1;
          const child = part(`NEW-${String(added).padStart(3, "0")}`, 0.1, "draft");
          rows.value = update(rows.value, parent.key, (item) => ({
            ...item,
            children: [...(item.children ?? []), child],
          }));
        },
        onDelete: (row: Item) => (rows.value = remove(rows.value, row.key)),
        onEdit: (edit: { row: Item; column: string; value: unknown }) =>
          (rows.value = update(rows.value, edit.row.key, (item) => ({
            ...item,
            [edit.column]: edit.value,
          }))),
      };
    },
    template: `<TreeTable v-bind="args" :rows="rows" :columns="args.columns.map((c) => c.key === 'name' || c.key === 'mass' ? { ...c, editable: (row) => !row.children } : c)"
      @move="onMove" @add-child="onAdd" @delete="onDelete" @cell-edit="onEdit" />`,
  }),
};

/** 10.09.4: a locked parent locks its rows below. */
export const Locked: Story = {
  args: {
    editMode: "cell",
    locked: (row: Item) => (row.key === "plenum" ? "Released in rev. B" : undefined),
    canUnlock: () => true,
  },
};

/** 10.09.1: children loaded on opening (a spinner on the toggle). */
export const LazyChildren: Story = {
  args: { openLevel: 1 },
  render: (args) => ({
    components: { TreeTable },
    setup: () => ({
      args,
      rows: assemblies.map((item) => ({ ...item, children: undefined, hasChildren: true })),
      load: (row: Item, done: (children?: Item[]) => void) =>
        setTimeout(
          () =>
            done(
              (assemblies.find((item) => item.key === row.key)?.children ?? []).map((item) =>
                item.children ? { ...item, children: undefined, hasChildren: true } : item,
              ),
            ),
          800,
        ),
    }),
    template: `<TreeTable v-bind="args" :rows="rows" @load-children="load" />`,
  }),
};

/** 10.09.4: skeleton first. */
export const Loading: Story = { args: { rows: [], loading: true } };

/** 10.09.4: the empty state. */
export const Empty: Story = { args: { rows: [] } };

/** 10.09.5: phones drill down one level at a time; the path as a breadcrumb; the total row. */
export const MobileDrill: Story = {
  args: {
    mobileWhen: "always",
    selectionMode: "multiple",
    cascade: true,
    totalRow: true,
    structure: true,
  },
  render: (args) => ({
    components: { TreeTable },
    setup: () => ({ args }),
    template: `<div style="max-width: 24rem"><TreeTable v-bind="args" /></div>`,
  }),
};

/** 10.09.5: an indented list, for shallow trees. */
export const MobileInline: Story = {
  args: { mobileWhen: "always", mobile: "inline", openLevel: 2 },
  render: MobileDrill.render,
};
