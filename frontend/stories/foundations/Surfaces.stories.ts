// Foundations · lines, elevation and the 10° cut (01.05, 01.06, 01.08).
import type { Meta, StoryObj } from "@storybook/vue3-vite";

import CutSample from "./CutSample.vue";

const meta = { title: "Foundations/Lines, elevation and cut" } satisfies Meta;
export default meta;

export const Lines: StoryObj = {
  render: () => ({
    setup: () => ({ lines: ["hair", "mark", "select", "severity", "track"] }),
    template: `
      <div style="display: grid; grid-template-columns: max-content 1fr; gap: var(--space-4) var(--space-5); align-items: center">
        <template v-for="line in lines" :key="line">
          <span class="type-mono-s" style="color: var(--color-ink-muted)">--line-{{ line }}</span>
          <div :style="{ borderTop: 'var(--line-' + line + ') solid var(--color-ink)' }"></div>
        </template>
      </div>`,
  }),
};

export const Elevation: StoryObj = {
  render: () => ({
    template: `
      <div style="display: flex; gap: var(--space-6); padding: var(--space-6); background: var(--color-bg)">
        <div v-for="level in ['1', '2']" :key="level" class="type-caption"
          :style="{ width: 'var(--width-menu-min)', padding: 'var(--space-5)', background: 'var(--color-surface-raised)',
                    boxShadow: 'var(--shadow-' + level + ')' }">--shadow-{{ level }}</div>
      </div>`,
  }),
};

/**
 * The cut mixin (abstracts): the fill sliced at 10° on the bottom-right, and
 * the focus ring following it (Tab to the samples); the ripple on touch.
 */
export const Cut: StoryObj = {
  render: () => ({
    components: { CutSample },
    template: `
      <div style="display: flex; gap: var(--space-5)">
        <CutSample>Release revision</CutSample>
        <CutSample outlined>Release revision</CutSample>
      </div>`,
  }),
};
