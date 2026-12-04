// Foundations · the icon union (01.09): every name the installed apps list in
// their icons.json, outline and filled.
import type { Meta, StoryObj } from "@storybook/vue3-vite";

import type { IconName } from "../../src/icon-names";
import { Icon } from "../../src/shared/components/primitives";
import icons from "../../icons.json";

const names = icons as IconName[];

const meta = { title: "Foundations/Icons" } satisfies Meta;
export default meta;

export const CoreIcons: StoryObj = {
  render: () => ({
    components: { Icon },
    setup: () => ({ names }),
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr)); gap: var(--space-4)">
        <div v-for="name in names" :key="name" style="display: flex; gap: var(--space-2); align-items: center">
          <Icon :name="name" /><Icon :name="name" filled />
          <span class="type-mono-s" style="color: var(--color-ink-muted)">{{ name }}</span>
        </div>
      </div>`,
  }),
};
