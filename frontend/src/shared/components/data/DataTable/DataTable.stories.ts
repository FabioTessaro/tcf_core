import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { Button } from "../../primitives/Button";
import type { MenuItem } from "../../overlays/Menu";
import type { StatusRule } from "../StatusIndicator/StatusIndicator.types";

import type { DataTableColumn, DataTableQuery } from "./DataTable.types";
import DataTable from "./DataTable.vue";
import { filterRows, sortRows } from "./table-model";

interface Part {
  key: string;
  code: string;
  name: string;
  material: string;
  status: "released" | "review" | "draft";
  owner: string;
  mass: number;
  updated: string;
  critical: boolean;
  progress: number;
  q1: number;
  q2: number;
  q3: number;
}

const names = [
  "Plenum, upper",
  "Plenum, lower",
  "Runner, left",
  "Runner, right",
  "Manifold, 4-1",
  "Flange, inlet",
  "Bracket, sensor",
  "Throttle body",
];
const materials = ["AlSi10Mg", "Ti6Al4V", "PA12-CF", "316L"];
const owners = ["M. Rossi", "L. Bianchi", "G. Verdi", "A. Weber"];
const states = ["released", "review", "draft"] as const;

const parts: Part[] = Array.from({ length: 240 }, (_, index) => ({
  key: `p${index}`,
  code: `INL-${String(420 + index).padStart(4, "0")}`,
  name: `${names[index % names.length]}${index >= names.length ? ` ${Math.floor(index / names.length) + 1}` : ""}`,
  material: materials[index % materials.length] ?? "",
  status: states[index % 3] ?? "draft",
  owner: owners[index % owners.length] ?? "",
  mass: Math.round((0.2 + ((index * 37) % 140) / 100) * 100) / 100,
  updated: new Date(Date.UTC(2026, 10, 30) - index * 86_400_000).toISOString().slice(0, 10),
  critical: index % 5 === 0,
  progress: ((index * 29) % 100) / 100,
  q1: 80 + ((index * 13) % 70),
  q2: 90 + ((index * 17) % 60),
  q3: 30 + ((index * 11) % 140),
}));

const rules: StatusRule[] = [
  { when: "released", label: "Released", tone: "success" },
  { when: "review", label: "In review", tone: "warning" },
  { when: "draft", label: "Draft", tone: "neutral" },
];

const columns: DataTableColumn<Part>[] = [
  {
    key: "code",
    label: "Part no.",
    type: "id",
    sortable: true,
    filter: "text",
    card: "id",
    width: 120,
  },
  { key: "name", label: "Name", sortable: true, filter: "text", card: "title" },
  { key: "material", label: "Material", filter: "values", groupable: true },
  {
    key: "status",
    label: "Status",
    type: "status",
    statusRules: rules,
    sortable: true,
    filter: "values",
    filterOptions: rules.map((rule) => ({ value: String(rule.when), label: rule.label })),
    groupable: true,
    card: "status",
  },
  { key: "owner", label: "Owner", type: "avatar", filter: "values" },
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
    width: 120,
  },
  { key: "updated", label: "Updated", type: "date", sortable: true, filter: "date", width: 120 },
];

/** A column of the base set, by key. */
function column(key: string): DataTableColumn<Part> {
  const found = columns.find((item) => item.key === key);
  if (!found) throw new Error(key);
  return found;
}
const first = parts[0] as Part;

const actions = (part: Part): MenuItem[] => [
  { key: "edit", label: "Edit", icon: "edit" },
  { key: "copy", label: "Copy part no.", icon: "content_copy" },
  { key: "release", label: "Release", disabled: part.status === "released" },
  { kind: "separator" },
  { key: "delete", label: "Delete", icon: "delete", danger: true },
];

/** The table for parts (the generic, instantiated). */
const PartTable = DataTable as typeof DataTable<Part>;

const meta = {
  title: "Data/DataTable",
  component: PartTable,
  tags: ["autodocs"],
  args: { rows: parts, columns, label: "Parts", cards: "never" },
  render: (args) => ({
    components: { DataTable },
    setup: () => ({ args }),
    template: `<DataTable v-bind="args" />`,
  }),
} satisfies Meta<typeof PartTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 10.01.1: the defaults: a 34 header, rows of 36 with rules, the paginator. */
export const Basic: Story = {};

/** 10.01.1: lines and density. */
export const LinesAndDensity: Story = {
  render: (args) => ({
    components: { DataTable },
    setup: () => ({
      args,
      few: parts.slice(0, 3),
      small: columns.slice(0, 2).concat(column("mass")),
    }),
    template: `
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px">
        <DataTable :rows="few" :columns="small" label="Rules" paging="none" cards="never" />
        <DataTable :rows="few" :columns="small" label="Grid" lines="grid" paging="none" cards="never" />
        <DataTable :rows="few" :columns="small" label="None" lines="none" paging="none" cards="never" />
        <DataTable :rows="few" :columns="small" label="Stripes" lines="stripes" paging="none" cards="never" />
        <DataTable :rows="few" :columns="small" label="Compact" density="compact" paging="none" cards="never" />
        <DataTable :rows="few" :columns="small" label="Default" paging="none" cards="never" />
        <DataTable :rows="few" :columns="small" label="Comfortable" density="comfortable" paging="none" cards="never" />
      </div>`,
  }),
};

/** 10.01.2: every cell type, conditional styling and an in-cell bar. */
export const CellTypes: Story = {
  args: {
    rows: parts.slice(0, 8),
    paging: "none",
    columns: [
      ...columns.slice(0, 2),
      column("status"),
      column("owner"),
      column("mass"),
      { key: "critical", label: "Critical", type: "boolean", width: 80 },
      {
        key: "progress",
        label: "Progress",
        type: "number",
        width: 140,
        format: (value) => `${Math.round(Number(value) * 100)} %`,
        style: (value) => ({
          bar: Number(value),
          tone: Number(value) < 0.2 ? "danger" : Number(value) < 0.5 ? "warning" : undefined,
        }),
      },
      {
        key: "q3",
        label: "Stock",
        type: "number",
        width: 96,
        style: (value) => (Number(value) < 60 ? { tone: "danger", icon: "error" } : undefined),
      },
    ] as DataTableColumn<Part>[],
  },
};

/** 10.01.3: multiple rows, the selection bar, row actions and the context menu. */
export const SelectionAndActions: Story = {
  args: {
    selectionMode: "multiple",
    rowActions: actions,
    contextMenu: true,
    selection: ["p1", "p2"],
  },
  render: (args) => ({
    components: { DataTable, Button },
    setup: () => ({ args, selection: ref(args.selection) }),
    template: `
      <DataTable v-bind="args" v-model:selection="selection">
        <template #toolbar><strong>Parts</strong></template>
        <template #selection-actions>
          <Button label="Export" size="s" fill="text" />
          <Button label="Delete" size="s" severity="danger" />
        </template>
      </DataTable>`,
  }),
};

/** 10.01.3: one row, by radio or a click. */
export const SingleSelection: Story = {
  args: { rows: parts.slice(0, 6), selectionMode: "single", paging: "none" },
};

/** 10.01.3: cell ranges (drag, or Shift + arrows; Ctrl + C copies), with a Rows / Cells toggle. */
export const CellSelection: Story = {
  args: {
    rows: parts.slice(0, 8),
    paging: "none",
    cellSelection: true,
    selectionMode: "multiple",
    columns: [
      column("code"),
      { key: "q1", label: "Q1", type: "number" },
      { key: "q2", label: "Q2", type: "number" },
      { key: "q3", label: "Q3", type: "number" },
    ] as DataTableColumn<Part>[],
  },
};

/** 10.01.4: sorting (Shift adds), resize, reorder and the column chooser, remembered. */
export const SortingAndColumns: Story = {
  args: {
    sort: [
      { field: "status", order: "asc" },
      { field: "mass", order: "desc" },
    ],
    resizable: true,
    reorderable: true,
    columnChooser: true,
    persistKey: "tcf_core.stories.parts-table",
    columns: columns.map((column) =>
      column.key === "code"
        ? { ...column, locked: true }
        : column.key === "updated"
          ? { ...column, hidden: true }
          : column,
    ),
  },
  render: (args) => ({
    components: { DataTable },
    setup: () => ({ args, sort: ref(args.sort) }),
    template: `<DataTable v-bind="args" v-model:sort="sort"><template #toolbar><strong>Parts</strong></template></DataTable>`,
  }),
};

/** 10.01.5: the filter row, header filters and chips with the match count. */
export const Filtering: Story = {
  args: {
    filterRow: true,
    filters: {
      status: { values: ["released", "review"] },
      mass: { conditions: [{ operator: "gt", value: 0.5 }] },
    },
  },
  render: (args) => ({
    components: { DataTable },
    setup: () => ({ args, filters: ref(args.filters) }),
    template: `<DataTable v-bind="args" v-model:filters="filters" />`,
  }),
};

/** 10.01.5: Load more instead of the paginator. */
export const LoadMore: Story = { args: { paging: "load-more", rowsPerPage: 10 } };

/** 10.01.6: frozen columns in a narrow, scrolling table. */
export const FrozenColumns: Story = {
  args: {
    scrollHeight: "20rem",
    rowActions: actions,
    selectionMode: "multiple",
    columns: [
      { ...column("code"), frozen: "start" },
      ...columns.slice(1).map((column) => ({ ...column, width: column.width ?? 160 })),
      { key: "q1", label: "Q1", type: "number", width: 120 },
      { key: "q2", label: "Q2", type: "number", width: 120 },
      { key: "q3", label: "Q3", type: "number", width: 120 },
    ] as DataTableColumn<Part>[],
  },
  render: (args) => ({
    components: { DataTable },
    setup: () => ({ args }),
    template: `<div style="max-width: 44rem"><DataTable v-bind="args" /></div>`,
  }),
};

/** 10.01.6: expandable rows with a detail, and a pinned totals row. */
export const ExpandAndPinned: Story = {
  args: {
    rows: parts.slice(0, 6),
    paging: "none",
    expandable: true,
    expanded: ["p1"],
    pinnedRows: [
      {
        ...first,
        key: "total",
        code: "",
        name: "Total",
        material: "",
        owner: "",
        status: "" as Part["status"],
        mass: parts.slice(0, 6).reduce((sum, part) => sum + part.mass, 0),
        updated: "",
      },
    ],
  },
  render: (args) => ({
    components: { DataTable },
    setup: () => ({ args }),
    template: `
      <DataTable v-bind="args">
        <template #detail="{ row }">
          <p style="margin: 0">{{ row.name }} · {{ row.material }} · owned by {{ row.owner }}</p>
        </template>
      </DataTable>`,
  }),
};

/** 10.01.6: grouping with totals, and tinted rows. */
export const Grouped: Story = {
  args: {
    rows: parts.slice(0, 24),
    groupBy: "status",
    paging: "none",
    rowTone: (part: Part) => (part.critical ? "danger" : undefined),
  },
};

/** 10.01.7: cell editing (Enter or double-click, Tab moves on), validation and locked rows. */
export const CellEditing: Story = {
  args: {
    rows: parts.slice(0, 8),
    paging: "none",
    editMode: "cell",
    locked: (part: Part) =>
      part.status === "released" ? "Released parts are read-only" : undefined,
    canUnlock: (part: Part) => part.owner === "M. Rossi",
    columns: columns.map((column) =>
      column.key === "name"
        ? {
            ...column,
            editable: true,
            validate: (value: unknown) =>
              String(value ?? "").trim() ? undefined : "A name is required",
          }
        : column.key === "mass"
          ? {
              ...column,
              editable: true,
              validate: (value: unknown) =>
                Number(value) > 0 ? undefined : "Mass must be above 0",
            }
          : column.key === "material"
            ? {
                ...column,
                editable: true,
                options: materials.map((value) => ({ value, label: value })),
              }
            : column,
    ),
  },
  render: (args) => ({
    components: { DataTable },
    setup: () => {
      const rows = ref([...args.rows]);
      const edit = ({ row, column, value }: { row: Part; column: string; value: unknown }) => {
        rows.value = rows.value.map((part) =>
          part.key === row.key ? { ...part, [column]: value } : part,
        );
      };
      return { args, rows, edit };
    },
    template: `<DataTable v-bind="args" :rows="rows" @cell-edit="edit" />`,
  }),
};

/** 10.01.7: a whole row edited at once, saved with ✓. */
export const RowEditing: Story = {
  args: {
    ...CellEditing.args,
    editMode: "row",
    locked: undefined,
    rowActions: actions,
  },
  render: CellEditing.render,
};

/** 10.01.8: skeleton rows while nothing is there yet. */
export const Loading: Story = { args: { rows: [], loading: true } };

/** 10.01.8: an overlay over rows that are being replaced. */
export const Refreshing: Story = { args: { loading: true } };

/** 10.01.8: empty, and empty because of the filters (with Clear filters). */
export const Empty: Story = {
  render: (args) => ({
    components: { DataTable },
    setup: () => ({ args }),
    template: `
      <div style="display: grid; gap: 16px">
        <DataTable :rows="[]" :columns="args.columns" label="Parts" cards="never" />
        <DataTable :rows="args.rows" :columns="args.columns" label="Parts" cards="never"
          :filters="{ name: { conditions: [{ operator: 'contains', value: 'zzz' }] } }" />
      </div>`,
  }),
};

/** Lazy mode: the owner sorts, filters and pages (here a fake server, 400 ms). */
export const Lazy: Story = {
  render: (args) => ({
    components: { DataTable },
    setup: () => {
      const rows = ref<Part[]>([]);
      const total = ref(0);
      const loading = ref(false);
      const query = (request: DataTableQuery) => {
        loading.value = true;
        setTimeout(() => {
          const matched = sortRows(
            filterRows(parts, request.filters, columns, "2026-11-30"),
            request.sort,
            columns,
          );
          const page = matched.slice(request.first, request.first + request.rows);
          rows.value = request.append ? [...rows.value, ...page] : page;
          total.value = matched.length;
          loading.value = false;
        }, 400);
      };
      return { args, rows, total, loading, query };
    },
    template: `<DataTable v-bind="args" :rows="rows" :total="total" :loading="loading" lazy @query="query" />`,
  }),
};

/** 10.01.8: Refresh in the toolbar; on cards (touch) also a pull from the top. */
export const Refreshable: Story = {
  args: { refreshable: true },
  render: (args) => ({
    components: { PartTable },
    setup: () => ({ args, refresh: (done: () => void) => setTimeout(done, 800) }),
    template: `<PartTable v-bind="args" @refresh="refresh"><template #toolbar><strong>Parts</strong></template></PartTable>`,
  }),
};

/** 10.01.9: cards (on phones, or below 600 px wide with cards "auto"). */
export const Cards: Story = {
  args: { cards: "always", selectionMode: "multiple", rowActions: actions, rowLink: () => "#" },
  render: (args) => ({
    components: { DataTable, Button },
    setup: () => ({ args }),
    template: `
      <div style="max-width: 24rem">
        <DataTable v-bind="args">
          <template #toolbar><strong>Parts</strong></template>
          <template #selection-actions>
            <Button label="Export" fill="outlined" severity="secondary" />
            <Button label="Delete" severity="danger" />
          </template>
        </DataTable>
      </div>`,
  }),
};

/** 10.01.9: cards "auto" switch on the table's own width: drag the frame. */
export const AutoCards: Story = {
  args: { cards: "auto" },
  render: (args) => ({
    components: { DataTable },
    setup: () => ({ args }),
    template: `<div style="resize: horizontal; overflow: auto; width: 34rem; border: 1px dashed">
      <DataTable v-bind="args" />
    </div>`,
  }),
};
