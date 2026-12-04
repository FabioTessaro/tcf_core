import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import ChipGroup from "./ChipGroup.vue";
import type { ChipItem } from "./ChipGroup.types";

const meta = {
  title: "Primitives/ChipGroup",
  component: ChipGroup,
  tags: ["autodocs"],
  args: { chips: [], label: "Materials" },
} satisfies Meta<typeof ChipGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

const materials = ["AlSi10Mg", "Ti6Al4V", "Inconel 718", "316L", "Maraging steel"];

/** Remove chips with ×, add them back: they fade and widen in, fade out. */
export const Values: Story = {
  render: () => ({
    components: { ChipGroup },
    setup() {
      const chips = ref<ChipItem[]>(materials.map((m) => ({ key: m, label: m })));
      const remove = (key: ChipItem["key"]) =>
        (chips.value = chips.value.filter((c) => c.key !== key));
      const reset = () => (chips.value = materials.map((m) => ({ key: m, label: m })));
      return { chips, remove, reset };
    },
    template: `
      <div style="display: grid; gap: var(--space-4); max-width: 20rem">
        <ChipGroup :chips="chips" label="Materials" @remove="remove" />
        <button class="type-button" type="button" @click="reset">Reset</button>
      </div>`,
  }),
};

export const Filters: Story = {
  render: () => ({
    components: { ChipGroup },
    setup() {
      const chips = ref<ChipItem[]>(
        ["Open", "Mine", "Overdue", "Released"].map((label, i) => ({
          key: label,
          label,
          kind: "filter",
          selected: i === 1,
        })),
      );
      const toggle = (key: ChipItem["key"], on: boolean) =>
        (chips.value = chips.value.map((c) => (c.key === key ? { ...c, selected: on } : c)));
      return { chips, toggle };
    },
    template: `<ChipGroup :chips="chips" label="Filters" @update:selected="toggle" />`,
  }),
};
