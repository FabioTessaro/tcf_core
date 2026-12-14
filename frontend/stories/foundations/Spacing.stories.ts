// Foundations · spacing, sizes and density (01.03, 01.04): the scales as
// they resolve now (viewport and density in the toolbar).
import type { Meta, StoryObj } from "@storybook/vue3-vite";

const meta = { title: "Foundations/Spacing and sizes" } satisfies Meta;
export default meta;

const bar = (token: string, label = token) => ({ token, label });

const Scale = (tokens: { token: string; label: string }[], dimension: "width" | "height") => ({
  setup: () => ({ tokens, dimension }),
  template: `
    <div style="display: grid; grid-template-columns: max-content 1fr; gap: var(--space-3) var(--space-5); align-items: center">
      <template v-for="t in tokens" :key="t.token">
        <span class="type-mono-s" style="color: var(--color-ink-muted)">{{ t.label }}</span>
        <div :style="{ [dimension]: 'var(' + t.token + ')', [dimension === 'width' ? 'height' : 'width']: 'var(--space-4)',
                       background: 'var(--color-accent-subtle)', border: 'var(--line-hair) solid var(--color-accent)' }"></div>
      </template>
    </div>`,
});

export const Space: StoryObj = {
  render: () =>
    Scale(
      ["1", "2", "3", "4", "5", "6", "7", "8"].map((k) => bar(`--space-${k}`)),
      "width",
    ),
};

export const ControlHeights: StoryObj = {
  render: () =>
    Scale(
      ["xs", "s", "m", "l", "xl"].map((k) => bar(`--size-control-${k}`)),
      "height",
    ),
};

/** Change the density in the toolbar: phones keep the touch heights. */
export const Density: StoryObj = {
  render: () =>
    Scale(
      [
        "control-height",
        "control-padding-x",
        "row-height",
        "item-height",
        "card-padding",
        "form-gap",
      ].map((k) => bar(`--density-${k}`)),
      "width",
    ),
};

export const IconBoxes: StoryObj = {
  render: () =>
    Scale(
      ["s", "m", "l", "xl", "2xl", "3xl"].map((k) => bar(`--size-icon-${k}`)),
      "width",
    ),
};
