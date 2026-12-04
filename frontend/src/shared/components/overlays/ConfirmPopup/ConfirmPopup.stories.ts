import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { Button } from "@shared/components/primitives";

import ConfirmPopup from "./ConfirmPopup.vue";

const meta = {
  title: "Overlays/ConfirmPopup",
  component: ConfirmPopup,
  tags: ["autodocs"],
  args: { message: "Delete TCF-INL-0425 from this list?", confirmLabel: "Delete", tone: "danger" },
  argTypes: { tone: { control: "inline-radio", options: ["primary", "danger"] } },
} satisfies Meta<typeof ConfirmPopup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A row delete: focus starts on Cancel; Escape or outside cancels; the trigger stays pressed while open. On phones: a sheet. */
export const RowDelete: Story = {
  render: (args) => ({
    components: { ConfirmPopup, Button },
    setup: () => ({
      args,
      rows: ref(["TCF-INL-0420", "TCF-INL-0425", "TCF-INL-0431"]),
      open: ref<string | null>(null),
    }),
    template: `
      <ul style="list-style: none; margin: 0; padding: 0; max-width: 24rem; padding-bottom: var(--space-8)">
        <li v-for="row in rows" :key="row" class="type-body" style="display: flex; align-items: center; justify-content: space-between; min-height: var(--density-row-height); border-bottom: var(--line-hair) solid var(--color-line)">
          {{ row }} · Rev C
          <ConfirmPopup v-bind="args" :message="'Delete ' + row + ' from this list?'" :open="open === row"
            @update:open="(value) => (open = value ? row : null)" @confirm="rows = rows.filter((r) => r !== row)">
            <template #trigger="{ props }">
              <Button v-bind="props" :label="'Delete ' + row" icon="delete" icon-only fill="text" size="s" />
            </template>
          </ConfirmPopup>
        </li>
      </ul>`,
  }),
};

/** A neutral question with the help icon. */
export const Reset: Story = {
  ...RowDelete,
  render: (args) => ({
    components: { ConfirmPopup, Button },
    setup: () => ({ args, open: ref(true) }),
    template: `
      <div style="padding-bottom: var(--space-8)">
        <ConfirmPopup v-bind="args" v-model:open="open">
          <template #trigger="{ props }"><Button v-bind="props" label="Reset" fill="text" /></template>
        </ConfirmPopup>
      </div>`,
  }),
  args: { message: "Reset all filters?", confirmLabel: "Reset", tone: "primary" },
};
