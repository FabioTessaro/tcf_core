import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { Grid } from "../Grid";
import GridItem from "./GridItem.vue";

const meta = {
  title: "Layout/GridItem",
  component: GridItem,
  tags: ["autodocs"],
  args: { span: { desktop: 8, tablet: 6, phone: 4 } },
  render: (args) => ({
    components: { Grid, GridItem },
    setup: () => ({ args }),
    template: `
      <Grid>
        <GridItem v-bind="args"><div style="padding: var(--space-3); background: var(--color-accent-subtle); border: var(--line-hair) solid var(--color-accent)" class="type-body">This item</div></GridItem>
        <GridItem :span="{ desktop: 4, tablet: 2, phone: 4 }"><div style="padding: var(--space-3); background: var(--color-accent-subtle); border: var(--line-hair) solid var(--color-accent)" class="type-body">Rest</div></GridItem>
      </Grid>`,
  }),
} satisfies Meta<typeof GridItem>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Change the spans and the viewport. */
export const Default: Story = {};
