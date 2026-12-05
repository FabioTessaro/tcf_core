import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { Button } from "@shared/components/primitives";

import NavDrawer from "./NavDrawer.vue";

const meta = {
  title: "Navigation/NavDrawer",
  component: NavDrawer,
  tags: ["autodocs"],
  args: { open: false, label: "Navigation", position: "left", initialFocus: "close", full: false },
  argTypes: {
    position: { control: "inline-radio", options: ["left", "right"] },
    initialFocus: { control: "inline-radio", options: ["close", "first"] },
  },
} satisfies Meta<typeof NavDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The phone's navigation: Escape, the scrim, Back and a swipe towards the edge close it. */
export const Default: Story = {
  render: (args) => ({
    components: { NavDrawer, Button },
    setup: () => ({ args, open: ref(false) }),
    template: `
      <Button label="Menu" icon="menu" @click="open = true" />
      <NavDrawer v-bind="args" v-model:open="open">
        <template #header><strong class="type-body-strong">TCF Parts</strong></template>
        <nav aria-label="Main" class="type-body" style="display: grid; padding: var(--space-2) var(--space-3); gap: var(--space-2)">
          <a href="#">Dashboard</a><a href="#">Parts</a><a href="#">Orders</a>
        </nav>
        <template #footer><span class="type-body-s">Signed in</span></template>
      </NavDrawer>`,
  }),
};
