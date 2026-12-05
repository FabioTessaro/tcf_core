import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import Stepper from "./Stepper.vue";

const steps = [
  { value: "part", label: "Part", summary: "TCF-INL-0420" },
  { value: "material", label: "Material", errors: 1 },
  { value: "supply", label: "Supply", optional: true },
  { value: "review", label: "Review" },
];

const meta = {
  title: "Layout/Stepper",
  component: Stepper,
  tags: ["autodocs"],
  args: {
    steps,
    label: "New part",
    layout: "horizontal",
    slanted: false,
    linear: false,
    actions: true,
    finishLabel: "Create part",
  },
  argTypes: {
    layout: { control: "inline-radio", options: ["horizontal", "below", "vertical", "process"] },
  },
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof meta>;

const render: Story["render"] = (args) => ({
  components: { Stepper },
  setup: () => ({ args, value: ref("part") }),
  template: `
    <Stepper v-bind="args" v-model="value">
      <template #step="{ step }">
        <label class="type-field-label" :for="'f-' + step.value">{{ step.label }} field</label>
        <input :id="'f-' + step.value" class="type-input" />
      </template>
    </Stepper>`,
});

/** Steps across the top; the step is announced and its first field takes focus. Phones: a counter and a bottom bar. */
export const Horizontal: Story = { render };

export const LabelsBelow: Story = { args: { layout: "below" }, render };

export const Vertical: Story = { args: { layout: "vertical" }, render };

/** Process: slanted segments for a production route. */
export const Process: Story = {
  args: { layout: "process", slanted: true, actions: false },
  render,
};

/** Linear: each step must validate before the next. */
export const Linear: Story = { args: { linear: true, validate: () => true }, render };
