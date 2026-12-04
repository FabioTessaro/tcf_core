// Foundations · motion (01.13, 03.01): v-reveal on a dashboard. Blocks in
// view show at once; those below fade in once, staggered, as they scroll in.
import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { vReveal } from "@shared/directives";

const meta = { title: "Foundations/Motion" } satisfies Meta;
export default meta;

export const AnimateOnScroll: StoryObj = {
  render: () => ({
    directives: { reveal: vReveal },
    setup: () => ({ blocks: Array.from({ length: 12 }, (_, i) => i + 1) }),
    template: `
      <div style="height: 32rem; overflow-y: auto">
        <p class="type-body">Scroll down: each block fades in and rises 8 px the first time it shows.</p>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-4); padding-top: 28rem">
          <section v-for="n in blocks" :key="n" v-reveal="{ rise: true }" tabindex="0" class="type-body"
                   style="height: 8rem; padding: var(--space-4); background: var(--color-surface); border: var(--line-hair) solid var(--color-line)">
            KPI tile {{ n }}
          </section>
        </div>
      </div>`,
  }),
};
