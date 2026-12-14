import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { FormField } from "../FormField";
import { InputText } from "../InputText";

import Fluid from "./Fluid.vue";

const meta = {
  title: "Forms/Fluid",
  component: Fluid,
  tags: ["autodocs"],
} satisfies Meta<typeof Fluid>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Fields inside fill their column; one can opt out with :fluid="false". */
export const Default: Story = {
  render: () => ({
    components: { Fluid, FormField, InputText },
    template: `
      <Fluid style="max-width: 32rem; display: grid; gap: var(--space-4)">
        <FormField label="Description"><InputText /></FormField>
        <FormField label="Code"><InputText :fluid="false" :chars="8" mono /></FormField>
      </Fluid>`,
  }),
};
