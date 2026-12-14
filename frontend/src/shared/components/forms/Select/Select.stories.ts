import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { FormField } from "../FormField";
import type { SelectOption } from "../OptionList";

import Select from "./Select.vue";

const suppliers: SelectOption[] = [
  "Fonderia Nord",
  "Meccanica Sud",
  "Officine Est",
  "Plastiche Ovest",
  "Stampi Centro",
  "Torneria Alta",
  "Utensili Bassa",
  "Verniciature Lago",
  "Zincatura Monte",
  "Acciai Valle",
  "Bulloneria Mare",
].map((name, index) => ({ value: index, label: name, meta: index % 3 ? "Modena" : "Brescia" }));

const statuses: SelectOption[] = [
  { value: "draft", label: "Draft" },
  { value: "review", label: "In review" },
  { value: "released", label: "Released" },
  { value: "obsolete", label: "Obsolete", disabled: true },
];

const meta = {
  title: "Forms/Select",
  component: Select,
  tags: ["autodocs"],
  args: { ariaLabel: "Status", options: statuses, placeholder: "Choose…", filter: "auto" },
  argTypes: { filter: { control: "inline-radio", options: ["auto", "panel", "field", "none"] } },
  render: (args) => ({
    components: { Select },
    setup: () => ({ args, value: ref<string | null>(null) }),
    template: `<div style="max-width: 20rem; padding-bottom: var(--space-12)"><Select v-bind="args" v-model="value" /></div>`,
  }),
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A few options: no filter; closed, typing picks the next match. */
export const Default: Story = {};

/** Ten or more: a filter in the panel. */
export const Filtered: Story = {
  args: { ariaLabel: "Supplier", options: suppliers, clearable: true },
};

/** Several values as chips; past three, +n. */
export const Multiple: Story = {
  args: { ariaLabel: "Suppliers", options: suppliers, multiple: true },
  render: (args) => ({
    components: { Select },
    setup: () => ({ args, value: ref([0, 2]) }),
    template: `<div style="max-width: 24rem; padding-bottom: var(--space-12)"><Select v-bind="args" v-model="value" /></div>`,
  }),
};

/** Typed in the field, searched on the server after a pause, with "Create" when nothing matches (05.29.5). */
export const RemoteWithCreate: Story = {
  render: () => ({
    components: { Select, FormField },
    setup: () => {
      const all = ref([...suppliers]);
      const options = ref<SelectOption[]>([]);
      const loading = ref(false);
      const value = ref<number | null>(null);
      const search = (query: string) => {
        loading.value = true;
        setTimeout(() => {
          options.value = all.value.filter((option) =>
            option.label.toLowerCase().includes(query.toLowerCase()),
          );
          loading.value = false;
        }, 400);
      };
      const create = (label: string) => {
        const option = { value: all.value.length, label };
        all.value.push(option);
        options.value = [option];
        value.value = option.value;
      };
      return { options, loading, value, search, create };
    },
    template: `
      <div style="max-width: 20rem; padding-bottom: var(--space-12)">
        <FormField label="Supplier">
          <Select v-model="value" :options="options" filter="field" remote creatable :loading="loading" icon="search"
            placeholder="Search suppliers" @search="search" @create="create" />
        </FormField>
      </div>`,
  }),
};
