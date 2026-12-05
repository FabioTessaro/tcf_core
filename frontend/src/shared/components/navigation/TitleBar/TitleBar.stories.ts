import type { Meta, StoryObj } from "@storybook/vue3-vite";

import TitleBar from "./TitleBar.vue";

const meta = {
  title: "Navigation/TitleBar",
  component: TitleBar,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen", viewport: { defaultViewport: "phone" } },
  args: {
    variant: "section",
    leading: "menu",
    title: "Parts",
    actions: [
      { label: "Search", icon: "search" },
      { label: "Filter", icon: "filter_list" },
      { label: "Settings", icon: "settings" },
    ],
  },
  argTypes: {
    variant: {
      control: "inline-radio",
      options: ["section", "detail", "task", "selection", "search"],
    },
  },
} satisfies Meta<typeof TitleBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A root page: the menu button, the title, one action and More. */
export const Section: Story = {};

export const Detail: Story = {
  args: {
    variant: "detail",
    title: "TCF-INL-0420",
    subtitle: "Plenum, upper",
    backLabel: "Parts",
    actions: [{ label: "Edit", icon: "edit" }],
  },
};

/** A full-screen task: Cancel, the title, Done. */
export const Task: Story = {
  args: { variant: "task", title: "New part", doneLabel: "Save", actions: [] },
};

export const Selection: Story = {
  args: {
    variant: "selection",
    count: 3,
    actions: [
      { label: "Export", icon: "download" },
      { label: "Delete", icon: "delete" },
    ],
  },
};

export const Search: Story = {
  args: { variant: "search", searchLabel: "Search parts", backLabel: "Parts", actions: [] },
};
