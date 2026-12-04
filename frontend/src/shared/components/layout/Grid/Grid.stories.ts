import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { GridItem } from "../GridItem";
import Grid from "./Grid.vue";

const meta = {
  title: "Layout/Grid",
  component: Grid,
  tags: ["autodocs"],
  args: { autoFit: false },
} satisfies Meta<typeof Grid>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 12 columns on desktop, 8 on tablets, 4 on phones (viewport toolbar). */
export const Columns: Story = {
  render: () => ({
    components: { Grid, GridItem },
    template: `
      <Grid>
        <GridItem v-for="n in 12" :key="n" :span="1"><div style="padding: var(--space-3); background: var(--color-accent-subtle); border: var(--line-hair) solid var(--color-accent)" class="type-body">{{ n }}</div></GridItem>
      </Grid>`,
  }),
};

/** 8 + 4 for content and side (8 over 8 on tablets), 6 + 6, KPI tiles 3 × 4 (2 + 2 on phones). */
export const CommonSpans: Story = {
  render: () => ({
    components: { Grid, GridItem },
    template: `
      <Grid>
        <GridItem :span="{ desktop: 8 }"><div style="padding: var(--space-3); background: var(--color-accent-subtle); border: var(--line-hair) solid var(--color-accent)" class="type-body">Content · 8</div></GridItem>
        <GridItem :span="{ desktop: 4, tablet: 8 }"><div style="padding: var(--space-3); background: var(--color-accent-subtle); border: var(--line-hair) solid var(--color-accent)" class="type-body">Side · 4</div></GridItem>
        <GridItem :span="6"><div style="padding: var(--space-3); background: var(--color-accent-subtle); border: var(--line-hair) solid var(--color-accent)" class="type-body">Half · 6</div></GridItem>
        <GridItem :span="6"><div style="padding: var(--space-3); background: var(--color-accent-subtle); border: var(--line-hair) solid var(--color-accent)" class="type-body">Half · 6</div></GridItem>
        <GridItem v-for="n in 4" :key="n" :span="{ desktop: 3, tablet: 4, phone: 2 }"><div style="padding: var(--space-3); background: var(--color-accent-subtle); border: var(--line-hair) solid var(--color-accent)" class="type-body">KPI {{ n }}</div></GridItem>
      </Grid>`,
  }),
};

/** As many as fit at 240 px or wider (160 on phones), for cards and tiles. */
export const AutoFit: Story = {
  render: () => ({
    components: { Grid, GridItem },
    template: `
      <Grid auto-fit>
        <GridItem v-for="n in 7" :key="n"><div style="padding: var(--space-3); background: var(--color-accent-subtle); border: var(--line-hair) solid var(--color-accent)" class="type-body">Card {{ n }}</div></GridItem>
      </Grid>`,
  }),
};
