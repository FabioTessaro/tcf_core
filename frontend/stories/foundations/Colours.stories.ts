// Foundations · colour roles (01.01): every --color-* token of the current
// theme (toolbar). The values come from the tokens, never from here.
import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { colorRoles } from "../../tailwind.preset";

const meta = { title: "Foundations/Colours" } satisfies Meta;
export default meta;

export const Roles: StoryObj = {
  render: () => ({
    setup: () => ({ roles: colorRoles }),
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr)); gap: var(--space-4)">
        <figure v-for="role in roles" :key="role" style="display: grid; gap: var(--space-2)">
          <div :style="{ height: 'var(--space-8)', background: 'var(--color-' + role + ')',
                         border: 'var(--line-hair) solid var(--color-line)' }"></div>
          <figcaption class="type-mono-s" style="color: var(--color-ink-muted)">--color-{{ role }}</figcaption>
        </figure>
      </div>`,
  }),
};
