import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { Button } from "@shared/components/primitives";

import Message from "./Message.vue";

const meta = {
  title: "Feedback/Message",
  component: Message,
  tags: ["autodocs"],
  args: {
    severity: "warning",
    variant: "normal",
    size: "m",
    title: "Release blocked",
    text: "Revision C is waiting for 2 sign-offs before it can be released.",
    action: { label: "View sign-offs", href: "#sign-offs" },
  },
  argTypes: {
    severity: {
      control: "inline-radio",
      options: ["info", "success", "warning", "danger", "help"],
    },
    variant: { control: "inline-radio", options: ["normal", "outlined", "subtle", "contrast"] },
    size: { control: "inline-radio", options: ["s", "m", "l"] },
  },
} satisfies Meta<typeof Message>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Anatomy: Story = {};

const samples = [
  ["info", "Drawings sync every night at 02:00."],
  ["success", "Revision C released to 4 suppliers."],
  ["warning", "Material certificate expires in 12 days."],
  ["danger", "Upload failed: the file is over 20 MB."],
  ["help", "This part is shared with Exhaust."],
];

/** Five severities in normal, outlined and subtle; the contrast style and one without icon. */
export const Styles: Story = {
  render: () => ({
    components: { Message },
    setup: () => ({ samples }),
    template: `
      <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 20rem)); gap: var(--space-5)">
        <div v-for="variant in ['normal', 'outlined', 'subtle']" :key="variant" style="display: grid; gap: var(--space-2); align-content: start">
          <Message v-for="[severity, text] in samples" :key="severity" :severity="severity" :variant="variant" :text="text" />
        </div>
        <Message variant="contrast" text="You are viewing the archive." :action="{ label: 'Back to live', href: '#live' }" />
        <Message severity="help" :icon="false" text="Prices exclude VAT." />
      </div>`,
  }),
};

/** Three sizes; informational ones may close; a confirmation may close itself (hover pauses it). */
export const SizesAndClosing: Story = {
  render: () => ({
    components: { Message, Button },
    template: `
      <div style="display: grid; gap: var(--space-3); max-width: 28rem">
        <Message severity="success" size="s" text="Revision C released to 4 suppliers." closable />
        <Message severity="success" text="Revision C released to 4 suppliers." closable />
        <Message severity="success" size="l" title="Revision C released" text="Suppliers were notified by email." closable />
        <Message severity="success" text="Draft saved." :life="5000" closable />
        <Message severity="warning" title="Hold this part?" text="Production stops until the hold is lifted.">
          <template #actions>
            <Button label="Not now" size="s" fill="text" />
            <Button label="Hold" size="s" severity="warning" fill="solid" />
          </template>
        </Message>
      </div>`,
  }),
};

/** In a form: the summary takes focus on submit and links to each field; subtle messages sit under fields. */
export const InAForm: Story = {
  render: () => ({
    components: { Message },
    template: `
      <form style="display: grid; gap: var(--space-2); max-width: 24rem" @submit.prevent>
        <Message severity="danger" title="Not saved" text="Fix 2 fields before saving:" :fields="[{ label: 'Part number', id: 'pn' }, { label: 'Material', id: 'mat' }]" />
        <label class="type-field-label" for="pn">Part number *</label>
        <input id="pn" class="type-input" value="TCF-INL-04" aria-invalid="true" aria-describedby="pn-error" />
        <Message id="pn-error" severity="danger" variant="subtle" text="Use the format TCF-XXX-0000" />
        <label class="type-field-label" for="mat">Material *</label>
        <input id="mat" class="type-input" aria-invalid="true" />
        <label class="type-field-label" for="mass">Mass · g</label>
        <input id="mass" class="type-input" value="1240" />
        <Message severity="warning" variant="subtle" text="Heavier than revision B by 18 %." />
      </form>`,
  }),
};
