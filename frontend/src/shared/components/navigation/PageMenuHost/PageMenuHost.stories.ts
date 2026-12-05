import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { onBeforeUnmount } from "vue";

import { enablePageMenu, usePageMenu } from "../ContextMenu/page-menu";

import PageMenuHost from "./PageMenuHost.vue";

const meta = {
  title: "Navigation/PageMenuHost",
  component: PageMenuHost,
  tags: ["autodocs"],
} satisfies Meta<typeof PageMenuHost>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Mounted once by the app (and by the story preview). Inert until an app
 * calls enablePageMenu; then a right-click on the page opens This page and
 * Anywhere. Not on phones.
 */
export const Enabled: Story = {
  render: () => ({
    setup: () => {
      const off = enablePageMenu([{ label: "Search", icon: "search" }]);
      usePageMenu([{ label: "Print", icon: "list_alt" }]);
      onBeforeUnmount(off);
      return {};
    },
    template: `<p class="type-body" style="min-height: 12rem">Right-click anywhere here.</p>`,
  }),
};
