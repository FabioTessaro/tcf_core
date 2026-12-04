import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { Avatar, Button } from "@shared/components/primitives";

import Popover from "./Popover.vue";

const meta = {
  title: "Overlays/Popover",
  component: Popover,
  tags: ["autodocs"],
  args: { title: "Wall thickness", placement: "bottom-start" },
} satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Field help: click the icon; outside, Escape or the icon closes it; Tab past the link closes it. On phones: a bottom sheet. */
export const FieldHelp: Story = {
  render: (args) => ({
    components: { Popover, Button },
    setup: () => ({ args, open: ref(false) }),
    template: `
      <div style="display: flex; gap: var(--space-2); align-items: center; padding-bottom: var(--space-8)">
        <label class="type-field-label" for="wall">Wall thickness · mm</label>
        <Popover v-bind="args" v-model:open="open">
          <template #trigger="{ props }">
            <Button v-bind="props" label="About wall thickness" icon="info" icon-only fill="text" size="s" />
          </template>
          <p style="margin: 0">Minimum 2.0 mm for SLM parts in AlSi10Mg. Thinner walls need a design review.</p>
          <p style="margin: var(--space-2) 0 0"><a href="#rules">Design rules</a></p>
        </Popover>
        <input id="wall" class="type-input" value="2.4" />
      </div>`,
  }),
};

/** A contact card with two actions in the footer. */
export const Person: Story = {
  render: () => ({
    components: { Popover, Button, Avatar },
    setup: () => ({ open: ref(true) }),
    template: `
      <div style="padding-bottom: 12rem">
        <Popover v-model:open="open" label="Marco Rossi">
          <template #trigger="{ props }"><Button v-bind="props" label="M. Rossi" fill="link" /></template>
          <div style="display: flex; gap: var(--space-3); align-items: center">
            <Avatar name="Marco Rossi" size="l" />
            <div>
              <div class="type-body-strong">Marco Rossi</div>
              <div class="type-caption">Design engineer · Inlet</div>
              <div class="type-caption">m.rossi@tcf.example</div>
            </div>
          </div>
          <template #footer="{ close }">
            <Button label="Message" fill="text" severity="primary" size="s" @click="close" />
            <Button label="Profile" size="s" @click="close" />
          </template>
        </Popover>
      </div>`,
  }),
};
