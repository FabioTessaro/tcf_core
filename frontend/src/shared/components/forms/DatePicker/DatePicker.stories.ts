import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { FormField } from "../FormField";

import DatePicker from "./DatePicker.vue";

const meta = {
  title: "Forms/DatePicker",
  component: DatePicker,
  tags: ["autodocs"],
  args: { ariaLabel: "Due date", mode: "date", showToday: true },
  argTypes: { mode: { control: "inline-radio", options: ["date", "range", "time", "datetime"] } },
  render: (args) => ({
    components: { DatePicker },
    setup: () => ({ args, value: ref(null) }),
    template: `
      <div style="max-width: 20rem; padding-bottom: 24rem">
        <DatePicker v-bind="args" v-model="value" />
        <p class="type-caption">Stored: {{ value ?? '—' }}</p>
      </div>`,
  }),
} satisfies Meta<typeof DatePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Typed in the locale's order or picked: arrows move by day and week, Page Up / Down by month. */
export const Date: Story = {};

/** Limits and unavailable days (weekends here): typed ones are errors, the calendar skips them. */
export const Limits: Story = {
  render: () => ({
    components: { DatePicker, FormField },
    setup: () => ({
      value: ref(null),
      weekend: (date: string) => [0, 6].includes(new globalThis.Date(`${date}T12:00:00`).getDay()),
    }),
    template: `
      <div style="max-width: 20rem; padding-bottom: 24rem">
        <FormField label="Delivery" helper="Working days in 2027">
          <DatePicker v-model="value" min="2027-01-01" max="2027-12-31" :is-disabled="weekend" />
        </FormField>
      </div>`,
  }),
};

/** Two clicks make a range; the second end follows the pointer. */
export const Range: Story = { args: { mode: "range", ariaLabel: "Stay" } };

/** Time columns in steps of 15; a 12-hour clock where the locale uses one. */
export const Time: Story = { args: { mode: "time", ariaLabel: "Start time" } };

/** A date and a time in a named zone, stored as an instant (05.29.6). */
export const DateTimeZone: Story = {
  args: { mode: "datetime", ariaLabel: "Release", zone: "Europe/Rome", showZone: true },
};
