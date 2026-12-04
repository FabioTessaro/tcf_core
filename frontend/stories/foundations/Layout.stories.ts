// Foundations · layout (02): a record page built only from the layout
// components, and the safe area (02.07). Change the viewport in the toolbar.
import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { StatusIndicator } from "@shared/components/data";
import {
  Container,
  Grid,
  GridItem,
  Inline,
  Section,
  Spacer,
  Stack,
  Sticky,
} from "@shared/components/layout";
import { Tag } from "@shared/components/primitives";

const meta = { title: "Foundations/Layout", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;

const tile = `style="padding: var(--space-4); background: var(--color-surface); border: var(--line-hair) solid var(--color-line)"`;

/** One container; a sticky page header; sections in a stack; KPI tiles and an 8 + 4 grid. */
export const RecordPage: StoryObj = {
  render: () => ({
    components: {
      Container,
      Grid,
      GridItem,
      Inline,
      Section,
      Spacer,
      Stack,
      Sticky,
      StatusIndicator,
      Tag,
    },
    setup: () => ({
      rules: [{ when: "otherwise", label: "In review", tone: "info" }],
      kpis: [
        ["Mass", "1.24 kg"],
        ["Parts", "12"],
        ["Tests", "3 / 3"],
        ["Cost", "1,250.50 €"],
      ],
    }),
    template: `
      <div style="height: 100vh; overflow-y: auto">
        <main>
          <Sticky>
            <Container>
              <Inline align="between" style="padding-bottom: var(--space-4)">
                <Stack gap="1">
                  <h1 style="margin: 0">Plenum, upper</h1>
                  <Inline gap="2"><StatusIndicator value="review" :rules="rules" /><Tag label="Rev C" cut /></Inline>
                </Stack>
                <Inline gap="2">
                  <button type="button" class="type-button">Export</button>
                  <button type="button" class="type-button">Release</button>
                </Inline>
              </Inline>
            </Container>
          </Sticky>
          <Container flush-top>
            <Stack gap="6" style="padding-bottom: var(--space-7)">
              <Grid>
                <GridItem v-for="[label, value] in kpis" :key="label" :span="{ desktop: 3, tablet: 4, phone: 2 }">
                  <div ${tile}><Stack gap="1"><span class="type-caption">{{ label }}</span><span class="type-kpi">{{ value }}</span></Stack></div>
                </GridItem>
              </Grid>
              <Grid>
                <GridItem :span="{ desktop: 8 }">
                  <Section title="Geometry" description="Envelope, mass and the reference frame.">
                    <template #actions><button type="button" class="type-button">Edit</button></template>
                    <div ${tile}><span class="type-body">Bounding box 412 × 220 × 96 mm.</span></div>
                  </Section>
                </GridItem>
                <GridItem :span="{ desktop: 4, tablet: 8 }">
                  <Section title="Materials" :level="3">
                    <Inline as="ul" gap="2"><li><Tag label="AlSi10Mg" /></li><li><Tag label="ISO 9001" fill="success" icon="auto" /></li></Inline>
                  </Section>
                </GridItem>
              </Grid>
              <Section title="Tests" divider>
                <div class="type-body" style="height: 40rem; padding: var(--space-4); background: var(--color-surface); border: var(--line-hair) solid var(--color-line)">Long content to scroll under the header.</div>
              </Section>
            </Stack>
          </Container>
        </main>
      </div>`,
  }),
};

/** The insets of notches and home indicators as tokens (0 on desktop browsers); here simulated. */
export const SafeArea: StoryObj = {
  render: () => ({
    template: `
      <div style="--safe-top: 2.75rem; --safe-bottom: 2.125rem; position: relative; width: 23.4375rem; height: 40rem; margin: var(--space-5);
                  background: var(--color-bg); border: var(--line-hair) solid var(--color-line); display: flex; flex-direction: column">
        <header class="type-bar-title" style="padding: calc(var(--space-3) + var(--safe-top)) var(--space-4) var(--space-3); background: var(--color-surface)">
          Title bar · padded by --safe-top
        </header>
        <div class="type-body" style="flex: 1; padding: var(--space-4)">Content never reads the insets.</div>
        <footer class="type-body" style="padding: var(--space-3) var(--space-4) calc(var(--space-3) + var(--safe-bottom)); background: var(--color-surface)">
          Bottom bar · padded by --safe-bottom
        </footer>
      </div>`,
  }),
};
