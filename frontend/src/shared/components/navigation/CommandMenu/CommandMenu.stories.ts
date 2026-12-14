import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import type { CommandItem, CommandSearch } from "./CommandMenu.types";
import CommandMenu from "./CommandMenu.vue";

const items: CommandItem[] = [
  { label: "New part", icon: "add", shortcut: ["mod", "n"] },
  { label: "Open drawings", icon: "draft", keywords: ["cad", "pdf"] },
  { label: "Go to orders", icon: "list_alt", group: "Go to", to: "/orders" },
  { label: "Go to plants", icon: "factory", group: "Go to", to: "/plants" },
  {
    label: "Change theme…",
    icon: "settings",
    page: {
      label: "Theme",
      placeholder: "Choose a theme",
      items: [{ label: "Light" }, { label: "Dark" }, { label: "System" }],
    },
  },
];

const parts = Array.from({ length: 40 }, (_, i) => `TCF-INL-04${String(i).padStart(2, "0")}`);
const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("aborted", "AbortError"));
    });
  });

const search: CommandSearch = async (query, signal) => {
  await wait(80, signal);
  return parts
    .filter((part) => part.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 4)
    .map((label) => ({ label, description: "Plenum", icon: "inventory_2" }));
};

const deepSearch: CommandSearch = async (query, signal) => {
  await wait(900, signal);
  return Array.from({ length: 7 }, (_, i) => ({
    label: `Report ${i + 1} mentioning “${query}”`,
    icon: "draft",
  }));
};

const meta = {
  title: "Navigation/CommandMenu",
  component: CommandMenu,
  tags: ["autodocs"],
  args: {
    items,
    recents: [{ label: "TCF-INL-0420", description: "Plenum, upper", icon: "history" }],
    search,
    deepSearch,
    hotkey: true,
    trigger: true,
  },
} satisfies Meta<typeof CommandMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Ctrl/⌘+K or the trigger. Actions first, then quick matches; after a
 * 600 ms pause (or Enter on the last row) a deep search adds up to five
 * results. Rows with … open a page; Backspace goes back. Phones: the full
 * screen with Cancel.
 */
export const Dialog: Story = {
  render: (args) => ({
    components: { CommandMenu },
    setup: () => ({ args, open: ref(false) }),
    template: `<CommandMenu v-bind="args" v-model:open="open" />`,
  }),
};

/** In a page (a launcher, an empty state). */
export const Inline: Story = {
  args: { trigger: false, hotkey: false },
  render: (args) => ({
    components: { CommandMenu },
    setup: () => ({ args }),
    template: `<div style="max-width: 35rem"><CommandMenu v-bind="args" inline /></div>`,
  }),
};
