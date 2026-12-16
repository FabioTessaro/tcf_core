import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { Button } from "@shared/components/primitives";

import SideBar from "./SideBar.vue";
import type { SideBarSection } from "./SideBar.types";

const sections: SideBarSection[] = [
  {
    label: "Work",
    items: [
      { label: "Dashboard", icon: "dashboard", to: "/" },
      {
        label: "Parts",
        icon: "inventory_2",
        badge: 4,
        items: [
          { label: "Released", to: "/parts/released" },
          {
            label: "Drafts",
            items: [
              { label: "Mine", to: "/parts/drafts/mine" },
              { label: "Team", to: "/parts/drafts/team" },
            ],
          },
        ],
      },
      {
        label: "Orders",
        icon: "list_alt",
        to: "/orders",
        actions: [
          { label: "New order", icon: "add" },
          { label: "Export", icon: "download" },
        ],
      },
    ],
  },
  {
    label: "Plants",
    items: [
      { label: "Turin", icon: "factory", to: "/plants/turin", dot: true },
      { label: "Lyon", icon: "factory", to: "/plants/lyon" },
    ],
  },
];

const meta = {
  title: "Navigation/SideBar",
  component: SideBar,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: {
    sections,
    bottom: [{ label: "Settings", icon: "settings", to: "/settings" }],
    label: "Parts app",
    current: "Mine",
    variant: "default",
    collapsible: "rail",
    side: "left",
    mode: "push",
    backdrop: false,
    resizable: true,
    shortcut: true,
    mobile: "drawer",
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["default", "floating", "inset"] },
    collapsible: { control: "inline-radio", options: ["rail", "offcanvas", "none"] },
    side: { control: "inline-radio", options: ["left", "right"] },
    mode: { control: "inline-radio", options: ["push", "overlay"] },
    mobile: { control: "inline-radio", options: ["drawer", "fullscreen"] },
  },
} satisfies Meta<typeof SideBar>;

export default meta;
type Story = StoryObj<typeof meta>;

const render: Story["render"] = (args) => ({
  components: { SideBar, Button },
  setup: () => ({ args, collapsed: ref(false), drawer: ref(false), current: ref(args.current) }),
  template: `
    <div style="display: flex; height: 100vh" :style="{ flexDirection: args.side === 'right' ? 'row-reverse' : 'row' }">
      <SideBar v-bind="args" v-model:collapsed="collapsed" v-model:drawer="drawer" :current="current"
        @navigate="(link) => (current = link.key ?? link.label)">
        <template #header="{ rail }"><strong class="type-body-strong">{{ rail ? "T" : "TCF Parts" }}</strong></template>
        <template #footer="{ rail }"><span v-if="!rail" class="type-body-s">Signed in</span></template>
      </SideBar>
      <main style="flex: 1; padding: var(--space-4)" class="type-body">
        <Button label="Toggle (Ctrl+B)" @click="collapsed = !collapsed" />
        <Button label="Drawer (phones)" fill="text" @click="drawer = true" />
        <p>Current: {{ current }}</p>
      </main>
    </div>`,
});

/** Expanded; Ctrl/⌘+B or the footer button collapses it to the rail (flyouts for groups). Resizable and remembered. */
export const Default: Story = { args: { persist: "tcf_core.stories.sidebar" }, render };

export const Floating: Story = { args: { variant: "floating" }, render };

export const Inset: Story = { args: { variant: "inset" }, render };

/** Off-canvas over the content with a backdrop: Escape and a press outside close it. */
export const Overlay: Story = {
  args: { collapsible: "offcanvas", mode: "overlay", backdrop: true },
  render,
};

export const Right: Story = { args: { side: "right", collapsible: "offcanvas" }, render };
