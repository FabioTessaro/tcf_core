import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import BottomNav from "./BottomNav.vue";

const meta = {
  title: "Navigation/BottomNav",
  component: BottomNav,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen", viewport: { defaultViewport: "phone" } },
  args: {
    label: "Main",
    current: "Parts",
    hideOnScroll: false,
    items: [
      { label: "Home", icon: "home", to: "/" },
      { label: "Parts", icon: "inventory_2", to: "/parts", badge: 3 },
      { label: "Orders", icon: "list_alt", to: "/orders" },
      { label: "Alerts", icon: "notifications", to: "/alerts", dot: true },
    ],
  },
} satisfies Meta<typeof BottomNav>;

export default meta;
type Story = StoryObj<typeof meta>;

// The page feeds `current` from the route; here a tap on an item moves it.
const render: Story["render"] = (args) => ({
  components: { BottomNav },
  setup: () => ({ args, current: ref(args.current) }),
  template: `
    <div style="display: flex; flex-direction: column; min-height: 100vh">
      <div style="flex: 1; padding: var(--space-4)" class="type-body">
        <p>Current: {{ current }}</p>
        <p v-for="n in 40" :key="n">Row {{ n }}</p>
      </div>
      <BottomNav v-bind="args" :current="current" @navigate="(link) => (current = link.key ?? link.label)" />
    </div>`,
});

/** The phone's top destinations. */
export const Default: Story = { render };

/** Past four the fourth slot is More. */
export const More: Story = {
  args: {
    current: "Teams",
    items: [
      { label: "Home", icon: "home", to: "/" },
      { label: "Parts", icon: "inventory_2", to: "/parts" },
      { label: "Orders", icon: "list_alt", to: "/orders" },
      { label: "Plants", icon: "factory", to: "/plants" },
      { label: "Teams", icon: "group", to: "/teams" },
    ],
  },
  render,
};

/** Steps aside while the page scrolls down. */
export const HideOnScroll: Story = { args: { hideOnScroll: true }, render };
