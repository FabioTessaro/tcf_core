import type { Meta, StoryObj } from "@storybook/vue3-vite";

import LoadMore from "./LoadMore.vue";

const meta = {
  title: "Data/LoadMore",
  component: LoadMore,
  tags: ["autodocs"],
  args: { shown: 40, total: 240 },
} satisfies Meta<typeof LoadMore>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The paging of browsing lists, with the count. */
export const Default: Story = {};

/** Loading the next rows. */
export const Loading: Story = { args: { loading: true } };
