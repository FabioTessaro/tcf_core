import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import type { VirtualRange } from "./VirtualScroller.types";
import VirtualScroller from "./VirtualScroller.vue";

const parts = Array.from(
  { length: 12_000 },
  (_, index) => `TCF-INL-${String(index + 1).padStart(5, "0")} · Plenum, upper`,
);

const meta = {
  title: "Data/VirtualScroller",
  component: VirtualScroller,
  tags: ["autodocs"],
  args: { items: parts, itemSize: 36, height: "20rem", ariaLabel: "Parts" },
  render: (args) => ({
    components: { VirtualScroller },
    setup: () => ({ args }),
    template: `<div style="max-width: 28rem; border: 1px solid var(--color-line)">
      <VirtualScroller v-bind="args">
        <template #default="{ item }"><div class="type-cell" style="padding: 0 12px; line-height: 36px; border-bottom: 1px solid var(--color-line)">{{ item }}</div></template>
      </VirtualScroller></div>`,
  }),
} satisfies Meta<typeof VirtualScroller>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 12,000 rows; only those on screen plus 10 each side are drawn. Scroll fast for the position label. */
export const Default: Story = {};

/** Whole rows of cards are drawn. */
export const Grid: Story = {
  args: { columns: 4, itemSize: 96, gap: 8 },
  render: (args) => ({
    components: { VirtualScroller },
    setup: () => ({ args }),
    template: `<div style="max-width: 40rem"><VirtualScroller v-bind="args">
      <template #default="{ item, index }"><div style="height: 100%; padding: 8px; border: 1px solid var(--color-line)" class="type-cell"><strong>{{ index + 1 }}</strong><br>{{ item }}</div></template>
    </VirtualScroller></div>`,
  }),
};

/** Chunks of 200 load as the end comes near; missing rows are placeholders. */
export const LazyLoading: Story = {
  args: { items: [], total: 5000, chunk: 200 },
  render: (args) => ({
    components: { VirtualScroller },
    setup: () => {
      const items = ref<(string | undefined)[]>([]);
      function load(range: VirtualRange) {
        setTimeout(() => {
          const next = [...items.value];
          next.length = Math.max(next.length, range.end);
          next.splice(range.start, range.end - range.start, ...parts.slice(range.start, range.end));
          items.value = next;
        }, 800);
      }
      return { args, items, load };
    },
    template: `<div style="max-width: 28rem; border: 1px solid var(--color-line)">
      <VirtualScroller v-bind="args" :items="items" @load="load">
        <template #default="{ item }"><div class="type-cell" style="padding: 0 12px; line-height: 36px; border-bottom: 1px solid var(--color-line)">{{ item }}</div></template>
      </VirtualScroller></div>`,
  }),
};
