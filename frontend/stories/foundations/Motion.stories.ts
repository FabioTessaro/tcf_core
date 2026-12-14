// Foundations · motion (01.13, 03.01): v-reveal on a dashboard. Blocks in
// view show at once; those below animate in, staggered, as they scroll in.
// The controls set the effect, how far into view a block plays, the delay,
// the duration and whether it replays; Replay starts the page again.
import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { computed, ref } from "vue";

import { useReducedMotion } from "@shared/composables";
import { vReveal, type RevealOptions } from "@shared/directives";

interface Args {
  effect: NonNullable<RevealOptions["effect"]>;
  start: number;
  delay: number;
  duration: NonNullable<RevealOptions["duration"]>;
  once: boolean;
}

const meta = {
  title: "Foundations/Motion",
  args: { effect: "rise", start: 0.15, delay: 0, duration: "moderate", once: true },
  argTypes: {
    effect: {
      control: "inline-radio",
      options: ["fade", "rise", "slide-start", "slide-end", "scale"],
    },
    start: {
      control: { type: "range", min: 0, max: 1, step: 0.05 },
      description: "Share of the block in view before it plays",
    },
    delay: { control: { type: "number", min: 0, step: 50 }, description: "Extra delay, ms" },
    duration: { control: "inline-radio", options: ["base", "moderate", "slow", "long"] },
    once: { control: "boolean", description: "False replays each time it comes back into view" },
  },
} satisfies Meta<Args>;
export default meta;

export const AnimateOnScroll: StoryObj<Args> = {
  render: (args) => ({
    directives: { reveal: vReveal },
    setup: () => {
      const reduced = useReducedMotion();
      // A new key remounts the blocks, so a changed option or Replay starts over.
      const run = ref(0);
      const key = computed(() => `${JSON.stringify(args)}-${run.value}`);
      const scroller = ref<HTMLElement>();
      const replay = () => {
        if (scroller.value) scroller.value.scrollTop = 0;
        run.value += 1;
      };
      return {
        args,
        reduced,
        key,
        scroller,
        replay,
        blocks: Array.from({ length: 12 }, (_, i) => i + 1),
      };
    },
    template: `
      <div style="display: grid; gap: var(--space-3)">
        <div style="display: flex; gap: var(--space-3); align-items: center">
          <button type="button" class="type-body" @click="replay">Replay</button>
          <p class="type-body" style="margin: 0">Scroll down: each block plays the first time it shows.</p>
        </div>
        <p v-if="reduced" class="type-body" style="margin: 0; color: var(--color-warning)">
          Your system asks for reduced motion, so blocks show without animating.
        </p>
        <div ref="scroller" style="height: 32rem; overflow-y: auto; border: var(--line-hair) solid var(--color-line)">
          <div :key="key" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-4); padding: 34rem var(--space-4) var(--space-4)">
            <section v-for="n in blocks" :key="n" v-reveal="args" tabindex="0" class="type-body"
                     style="height: 8rem; padding: var(--space-4); background: var(--color-surface); border: var(--line-hair) solid var(--color-line)">
              KPI tile {{ n }}
            </section>
          </div>
        </div>
      </div>`,
  }),
};
