import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import Paginator from "./Paginator.vue";

const meta = {
  title: "Data/Paginator",
  component: Paginator,
  tags: ["autodocs"],
  args: { page: 6, rows: 10, total: 240 },
  render: (args) => ({
    components: { Paginator },
    setup: () => ({ args, page: ref(args.page), rows: ref(args.rows) }),
    template: `<Paginator v-bind="args" v-model:page="page" v-model:rows="rows" />`,
  }),
} satisfies Meta<typeof Paginator>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A window of 5 pages around the current one; first and last stay, gaps fold to "…". */
export const Full: Story = {};

/** Previous and Next with labels. */
export const Simple: Story = { args: { page: 3, rows: 20, variant: "simple" } };

/** A field to go to a page, for long results. */
export const JumpToPage: Story = { args: { page: 1, rows: 20, total: 2400, jump: true } };

/** The range reads as matches of total; Clear removes every filter. */
export const WithFiltering: Story = { args: { page: 1, rows: 20, total: 36, totalAll: 240 } };

/** Selection spans pages; "Select all 240" selects every match. */
export const WithSelection: Story = { args: { page: 1, rows: 20, selected: 20 } };

/** For narrow regions and side panels; phones always use it, the label opens "Go to page". */
export const Compact: Story = { args: { page: 3, rows: 20, variant: "compact" } };
