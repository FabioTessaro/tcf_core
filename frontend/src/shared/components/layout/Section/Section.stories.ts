import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { Stack } from "../Stack";
import Section from "./Section.vue";

const meta = {
  title: "Layout/Section",
  component: Section,
  tags: ["autodocs"],
  args: { title: "Geometry", level: 2, description: "Envelope, mass and the reference frame." },
  argTypes: { level: { control: "inline-radio", options: [2, 3] } },
  render: (args) => ({
    components: { Section },
    setup: () => ({ args }),
    template: `
      <Section v-bind="args">
        <template #actions><button type="button" class="type-button">Edit</button></template>
        <p class="type-body" style="margin: 0">Bounding box 412 × 220 × 96 mm.</p>
      </Section>`,
  }),
} satisfies Meta<typeof Section>;

export default meta;
type Story = StoryObj<typeof meta>;

/** With actions: a region named by its title; actions move under the description on phones. */
export const WithActions: Story = {};

export const Subsection: Story = {
  args: { title: "Owner and reviewers", level: 3, description: undefined },
};

/** The rhythm of a record page: sections 32 apart, subsections 24 (one step less on phones). */
export const RecordPage: Story = {
  render: () => ({
    components: { Section, Stack },
    template: `
      <Stack gap="6" style="max-width: 40rem">
        <Section title="Geometry" description="Envelope and mass.">
          <Stack gap="5">
            <Section title="Envelope" :level="3"><p class="type-body" style="margin: 0">412 × 220 × 96 mm</p></Section>
            <Section title="Mass" :level="3"><p class="type-body" style="margin: 0">1.24 kg</p></Section>
          </Stack>
        </Section>
        <Section title="Tests" divider>
          <template #actions><button type="button" class="type-button">Add test</button></template>
          <p class="type-body" style="margin: 0">Three tests, all passed.</p>
        </Section>
      </Stack>`,
  }),
};
