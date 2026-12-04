import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import ScrollTop from "./ScrollTop.vue";

const meta = {
  title: "Navigation/ScrollTop",
  component: ScrollTop,
  tags: ["autodocs"],
  args: { clearance: "none" },
  argTypes: { clearance: { control: "inline-radio", options: ["none", "speed-dial", "bar"] } },
} satisfies Meta<typeof ScrollTop>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Scroll the page down two screens: it appears bottom-right; it leaves within one screen of the top. */
export const Page: Story = {
  render: (args) => ({
    components: { ScrollTop },
    setup: () => ({ args }),
    template: `
      <main>
        <h1 style="margin: 0 0 var(--space-4)">Parts</h1>
        <p v-for="n in 200" :key="n" class="type-body" style="margin: 0; padding: var(--space-2) 0; border-bottom: var(--line-hair) solid var(--color-line)">TCF-INL-{{ 1000 + n }}</p>
        <ScrollTop v-bind="args" />
      </main>`,
  }),
};

/** In a scroll area: small and outlined in its corner. */
export const InAnArea: Story = {
  render: () => ({
    components: { ScrollTop },
    setup: () => ({ area: ref<HTMLElement | null>(null) }),
    template: `
      <div ref="area" tabindex="0" role="region" aria-label="Lines" style="height: 16rem; overflow: auto; border: var(--line-hair) solid var(--color-line)">
        <h2 style="margin: 0; padding: var(--space-3)">Lines</h2>
        <p v-for="n in 120" :key="n" class="type-body" style="margin: 0; padding: var(--space-1) var(--space-3)">Line {{ n }}</p>
        <ScrollTop :target="area" />
      </div>`,
  }),
};
