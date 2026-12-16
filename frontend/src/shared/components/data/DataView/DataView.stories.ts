import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { StatusIndicator } from "../StatusIndicator";
import type { StatusRule } from "../StatusIndicator/StatusIndicator.types";

import type { DataViewQuery, DataViewSortField } from "./DataView.types";
import DataView from "./DataView.vue";
import DataViewItem from "./DataViewItem.vue";

interface Part {
  key: string;
  name: string;
  code: string;
  status: "released" | "review" | "draft";
  mass: number;
  owner: string;
  updated: string;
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
const owners = ["M. Rossi", "L. Bianchi", "G. Verdi", "A. Weber"];
const states = ["released", "review", "draft"] as const;

const parts: Part[] = Array.from({ length: 240 }, (_, index) => ({
  key: `p${index}`,
  name: `${names[index % names.length]}${index >= names.length ? ` ${Math.floor(index / names.length) + 1}` : ""}`,
  code: `TCF-INL-${String(420 + index).padStart(4, "0")}`,
  status: states[index % 3] ?? "draft",
  mass: Math.round((0.2 + ((index * 37) % 140) / 100) * 100) / 100,
  owner: owners[index % owners.length] ?? "",
  updated: new Date(Date.UTC(2026, 10, 30) - index * 3_600_000 * 7).toISOString(),
}));

const rules: StatusRule[] = [
  { when: "released", label: "Released", tone: "success" },
  { when: "review", label: "In review", tone: "warning" },
  { when: "draft", label: "Draft", tone: "neutral" },
];

const sortFields: DataViewSortField[] = [
  { value: "updated", label: "Updated", desc: "Newest first", asc: "Oldest first", order: "desc" },
  { value: "name", label: "Name" },
  { value: "code", label: "Part no." },
  { value: "mass", label: "Mass", desc: "Heaviest first", asc: "Lightest first" },
];

const itemTemplate = `
  <template #item="{ item }">
    <DataViewItem :title="item.name" :code="item.code" href="#">
      <template #status><StatusIndicator :value="item.status" :rules="rules" /></template>
      <template #meta><span class="mono">{{ item.mass.toFixed(2) }} kg</span><span>{{ item.owner }}</span></template>
    </DataViewItem>
  </template>`;

const meta = {
  title: "Data/DataView",
  component: DataView,
  tags: ["autodocs"],
  args: { items: parts, title: "Parts", sortFields },
  render: (args) => ({
    components: { DataView, DataViewItem, StatusIndicator },
    setup: () => ({ args, rules }),
    template: `<div style="max-width: 50rem"><DataView v-bind="args">${itemTemplate}</DataView></div>`,
  }),
} satisfies Meta<typeof DataView>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Client mode: the view sorts and pages 240 parts itself. Phones: Load more. */
export const Default: Story = {};

/** Cards for recognising things by picture; 3–6 columns (2 on phones). */
export const Grid: Story = { args: { layout: "grid" } };

/** The layout is remembered: switch, then reload the story. */
export const Remembered: Story = { args: { persistKey: "tcf_core.stories.parts-view" } };

/** Focus moves to the first new item. */
export const LoadMore: Story = { args: { paging: "load-more" } };

/** The next rows load as the end comes within 200 px. */
export const InfiniteScroll: Story = {
  args: { paging: "infinite", rows: 20 },
  render: (args) => ({
    components: { DataView, DataViewItem, StatusIndicator },
    setup: () => ({ args, rules }),
    template: `<div style="max-width: 50rem; height: 30rem; overflow: auto"><DataView v-bind="args">${itemTemplate}</DataView></div>`,
  }),
};

/** First load: skeletons of the items' shape. */
export const Skeleton: Story = { args: { items: [], loading: true } };

export const SkeletonGrid: Story = { args: { items: [], loading: true, layout: "grid" } };

export const Empty: Story = { args: { items: [] } };

/**
 * Lazy mode: the owner sorts and pages (here a fake server taking 800 ms).
 * A page or sort change dims the items under a spinner.
 */
export const Lazy: Story = {
  args: { lazy: true, items: [] },
  render: (args) => ({
    components: { DataView, DataViewItem, StatusIndicator },
    setup() {
      const items = ref<Part[]>([]);
      const loading = ref(false);
      function onQuery(query: DataViewQuery): void {
        loading.value = true;
        setTimeout(() => {
          const sign = query.sort?.order === "desc" ? -1 : 1;
          const field = query.sort?.field ?? "name";
          const value = (part: Part) => String(Reflect.get(part, field));
          const sorted = [...parts].sort(
            (a, b) => sign * value(a).localeCompare(value(b), undefined, { numeric: true }),
          );
          const page = sorted.slice(query.first, query.first + query.rows);
          items.value = query.append ? [...items.value, ...page] : page;
          loading.value = false;
        }, 800);
      }
      return { args, rules, items, loading, onQuery, total: parts.length };
    },
    template: `<div style="max-width: 50rem"><DataView v-bind="args" :items="items" :total="total" :loading="loading" @query="onQuery">${itemTemplate}</DataView></div>`,
  }),
};

/** Lazy with Load more: pages are appended. */
export const LazyLoadMore: Story = {
  ...Lazy,
  args: { lazy: true, items: [], paging: "load-more" },
};
