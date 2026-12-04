// Foundations · type roles (01.02): every role through its type-<role>
// utility; sizes follow the viewport and the density (toolbar).
import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { typeRoles } from "../../tailwind.preset";

const meta = { title: "Foundations/Typography" } satisfies Meta;
export default meta;

export const Roles: StoryObj = {
  render: () => ({
    setup: () => ({ roles: typeRoles }),
    template: `
      <div style="display: grid; grid-template-columns: max-content 1fr; gap: var(--space-4) var(--space-6); align-items: baseline">
        <template v-for="role in roles" :key="role">
          <span class="type-mono-s" style="color: var(--color-ink-muted)">type-{{ role }}</span>
          <span :class="'type-' + role">Plenum, upper · TCF-INL-0410 · 1,250.00</span>
        </template>
      </div>`,
  }),
};
