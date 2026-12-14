import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { InputText } from "../InputText";
import { Select } from "../Select";

import Inplace from "./Inplace.vue";

const meta = {
  title: "Forms/Inplace",
  component: Inplace,
  tags: ["autodocs"],
} satisfies Meta<typeof Inplace>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Click to edit; Enter or ✓ saves, Escape or ✕ cancels, focus returns to the value. One at a time (05.29.3). */
export const Default: Story = {
  render: () => ({
    components: { Inplace, InputText, Select },
    setup: () => ({
      owner: ref("M. Rossi"),
      status: ref("review"),
      statuses: [
        { value: "draft", label: "Draft" },
        { value: "review", label: "In review" },
        { value: "released", label: "Released" },
      ],
      save: () => new Promise((resolve) => setTimeout(resolve, 600)),
    }),
    template: `
      <dl style="display: grid; grid-template-columns: 8rem 1fr; gap: var(--space-3); max-width: 28rem; align-items: center">
        <dt class="type-field-label">Owner</dt>
        <dd style="margin: 0">
          <Inplace v-model="owner" label="Owner" :save="save">
            <template #default="{ draft }"><InputText v-model="draft.value" aria-label="Owner" /></template>
          </Inplace>
        </dd>
        <dt class="type-field-label">Status</dt>
        <dd style="margin: 0">
          <Inplace v-model="status" label="Status" :text="statuses.find((s) => s.value === status)?.label">
            <template #default="{ draft }"><Select v-model="draft.value" :options="statuses" aria-label="Status" /></template>
          </Inplace>
        </dd>
      </dl>`,
  }),
};
