import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { computed, ref } from "vue";

import { FormField } from "../FormField";

import Checkbox from "./Checkbox.vue";

const meta = {
  title: "Forms/Checkbox",
  component: Checkbox,
  tags: ["autodocs"],
  args: { label: "Send a copy to the requester", description: "They get an e-mail with the PDF." },
  render: (args) => ({
    components: { Checkbox },
    setup: () => ({ args, value: ref(false) }),
    template: `<Checkbox v-bind="args" v-model="value" />`,
  }),
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** A list in a fieldset; "All" is mixed while some are ticked. */
export const List: Story = {
  render: () => ({
    components: { Checkbox, FormField },
    setup: () => {
      const all = ["step", "pdf", "dxf"];
      const value = ref(["pdf"]);
      const every = computed(() => value.value.length === all.length);
      const some = computed(() => value.value.length > 0 && !every.value);
      const toggleAll = (on: boolean) => (value.value = on ? [...all] : []);
      return { value, every, some, toggleAll };
    },
    template: `
      <FormField label="Formats" group helper="Sent with the release.">
        <Checkbox label="All" :model-value="every" :indeterminate="some" @update:model-value="toggleAll" />
        <div style="padding-inline-start: var(--space-6); display: grid; gap: var(--space-2)">
          <Checkbox v-model="value" value="step" label="3D model (STEP)" />
          <Checkbox v-model="value" value="pdf" label="Drawing (PDF)" />
          <Checkbox v-model="value" value="dxf" label="Drawing (DXF)" />
        </div>
      </FormField>`,
  }),
};

export const States: Story = {
  render: () => ({
    components: { Checkbox },
    template: `
      <div style="display: grid; gap: var(--space-2)">
        <Checkbox label="Disabled" disabled />
        <Checkbox label="Disabled, ticked" disabled :model-value="true" />
        <Checkbox label="Read-only" readonly :model-value="true" />
        <Checkbox label="Invalid" invalid />
      </div>`,
  }),
};
