import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import Rating from "./Rating.vue";

const meta = {
  title: "Forms/Rating",
  component: Rating,
  tags: ["autodocs"],
  args: { ariaLabel: "Service", words: true, clearable: true },
  render: (args) => ({
    components: { Rating },
    setup: () => ({ args, value: ref<number | null>(null) }),
    template: `<Rating v-bind="args" v-model="value" />`,
  }),
} satisfies Meta<typeof Rating>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Five native radios: arrows choose; clicking the chosen star clears. */
export const Default: Story = {};

/** Read-only: an image of the average, with the number of reviews. */
export const Average: Story = { args: { readonly: true, modelValue: 3.5, count: 12 } };

/** Half stars: the left half of a star gives a half; arrows step 0.5. */
export const Halves: Story = { args: { allowHalf: true } };
