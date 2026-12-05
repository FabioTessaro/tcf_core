import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { onBeforeUnmount } from "vue";

import ContextMenu from "./ContextMenu.vue";
import { enablePageMenu, usePageMenu } from "./page-menu";

const meta = {
  title: "Navigation/ContextMenu",
  component: ContextMenu,
  tags: ["autodocs"],
  args: {
    label: "TCF-INL-0420",
    subtitle: "Plenum, upper",
    items: [
      { label: "Open", icon: "open_in_new" },
      { label: "Duplicate" },
      { kind: "separator" },
      { label: "Delete", icon: "delete", danger: true },
    ],
  },
} satisfies Meta<typeof ContextMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

const rows = `
  <ul class="type-body" style="margin: 0; padding: 0; list-style: none; max-width: 24rem">
    <li v-for="n in 4" :key="n" style="border-bottom: var(--line-hair) solid var(--color-line)">
      <ContextMenu v-bind="args" :label="'TCF-INL-04' + (19 + n)">
        <button style="all: unset; display: block; padding: var(--space-2); width: 100%">TCF-INL-04{{ 19 + n }} · Plenum</button>
      </ContextMenu>
    </li>
  </ul>`;

/**
 * Right-click a row (or Shift+F10 / the Menu key, or a long-press on touch).
 * Shift+right-click, fields and selected text keep the browser's menu.
 */
export const OnRows: Story = {
  render: (args) => ({
    components: { ContextMenu },
    setup: () => ({ args }),
    template: rows,
  }),
};

/**
 * The global page menu (off by default; an app turns it on): right-click
 * anywhere for This page, then Anywhere. Targets with their own menu append
 * the page groups.
 */
export const WithPageMenu: Story = {
  render: (args) => ({
    components: { ContextMenu },
    setup: () => {
      const off = enablePageMenu([
        { label: "Search", icon: "search" },
        { label: "Keyboard shortcuts", icon: "keyboard" },
      ]);
      usePageMenu([{ label: "Export page", icon: "download" }]);
      onBeforeUnmount(off);
      return { args };
    },
    template: `<div style="min-height: 16rem"><p class="type-body">Right-click the empty page or a row.</p>${rows.replace("<ContextMenu", "<ContextMenu page-group")}</div>`,
  }),
};
