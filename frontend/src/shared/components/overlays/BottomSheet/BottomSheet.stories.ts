import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { Button, Icon } from "@shared/components/primitives";

import BottomSheet from "./BottomSheet.vue";

const meta = {
  title: "Overlays/BottomSheet",
  component: BottomSheet,
  tags: ["autodocs"],
  globals: { viewport: { value: "phone", isRotated: false } },
  args: { open: false, title: "INL-0420", subtitle: "Plenum, upper" },
} satisfies Meta<typeof BottomSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

const rows = `
  <ul style="list-style: none; margin: 0; padding: 0">
    <li v-for="row in rows" :key="row.label">
      <button type="button" class="type-body" :style="{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center', width: '100%', minHeight: 'var(--size-target-touch)', padding: 0, border: 0, background: 'none', color: row.danger ? 'var(--color-danger)' : 'var(--color-ink)' }" @click="open = false">
        <Icon :name="row.icon" /> {{ row.label }}
      </button>
    </li>
  </ul>`;

/** Actions: 44 rows, danger last; choosing closes it. Drag the handle up to 90 %, down past a third to close. */
export const Actions: Story = {
  render: (args) => ({
    components: { BottomSheet, Button, Icon },
    setup: () => ({
      args,
      open: ref(true),
      rows: [
        { label: "Open", icon: "open_in_new" },
        { label: "Duplicate", icon: "content_copy" },
        { label: "Move to…", icon: "folder" },
        { label: "Delete", icon: "delete", danger: true },
      ],
    }),
    template: `
      <Button label="Row actions" icon="more_vert" icon-only @click="open = true" />
      <BottomSheet v-bind="args" v-model:open="open">${rows}</BottomSheet>`,
  }),
};

/** A short form: a × and a sticky footer; a deeper step slides in inside the same sheet. */
export const FormAndSteps: Story = {
  render: () => ({
    components: { BottomSheet, Button },
    setup: () => ({ open: ref(true), step: ref(1) }),
    template: `
      <Button label="Edit part" @click="open = true; step = 1" />
      <BottomSheet v-model:open="open" title="Edit part" closable :step="step">
        <div v-if="step === 1" style="display: grid; gap: var(--space-3)">
          <label class="type-field-label" for="material">Material</label>
          <input id="material" class="type-input" value="AlSi10Mg" />
          <Button label="Choose supplier…" fill="text" severity="primary" @click="step = 2" />
        </div>
        <p v-else class="type-body">Officine Rossi S.r.l. · verified</p>
        <template #footer>
          <Button label="Cancel" fill="text" @click="open = false" />
          <Button label="Apply" severity="primary" fill="solid" @click="open = false" />
        </template>
      </BottomSheet>`,
  }),
};

/** Persistent: no scrim, the page stays usable; it rests as a 64 px peek; tap the handle. */
export const Persistent: Story = {
  render: () => ({
    components: { BottomSheet },
    template: `
      <p class="type-body">The viewer stays usable above.</p>
      <BottomSheet :open="true" title="Revision C" subtitle="TCF-INL-0420" persistent>
        <p class="type-body">Released 12 May · 4 suppliers</p>
      </BottomSheet>`,
  }),
};
