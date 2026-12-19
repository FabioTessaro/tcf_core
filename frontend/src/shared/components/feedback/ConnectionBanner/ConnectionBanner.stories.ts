import type { Meta, StoryObj } from "@storybook/vue3-vite";

import ConnectionBanner from "./ConnectionBanner.vue";

const meta = {
  title: "Feedback/ConnectionBanner",
  component: ConnectionBanner,
  tags: ["autodocs"],
  args: { offline: true },
} satisfies Meta<typeof ConnectionBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The connection is lost: fixed at the top of the page; "Try now" checks at once. */
export const Offline: Story = {};

/** Toggle "offline" off: the banner goes and "Connection restored" is announced. */
export const Online: Story = { args: { offline: false } };
