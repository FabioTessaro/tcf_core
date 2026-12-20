import type { Meta, StoryObj } from "@storybook/vue3-vite";

import type { FieldChange } from "./ChangeList.types";
import ChangeList from "./ChangeList.vue";

const changes: FieldChange[] = [
  { field: "status", label: "Status", before: "Draft", after: "Released" },
  { field: "revision", label: "Revision", before: "B", after: "C" },
  {
    field: "description",
    label: "Description",
    before: "Inlet housing, die-cast aluminium",
    after: "Inlet housing, die-cast aluminium, wall 2.4 mm at the runner",
  },
  { field: "supplier", label: "Supplier", before: null, after: "Fonderia Verdi S.r.l." },
  { field: "api_secret", label: "API secret", before: "*****", after: "*****" },
  {
    field: "scopes",
    label: "Scopes",
    before: [{ scope: "parties:read" }],
    after: [{ scope: "parties:read" }, { scope: "parties:write" }],
  },
];

const meta = {
  title: "Data/ChangeList",
  component: ChangeList,
  tags: ["autodocs"],
  args: { changes, hiddenValue: "*****" },
  render: (args) => ({
    components: { ChangeList },
    setup: () => ({ args }),
    template: `<div style="max-width: 48rem"><ChangeList v-bind="args" /></div>`,
  }),
} satisfies Meta<typeof ChangeList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An audit event's changes: empty values and hidden secrets are words. */
export const Default: Story = {};

/** Values written by the caller: here numbers with their unit. */
export const Formatted: Story = {
  args: {
    changes: [
      { field: "wall", label: "Wall at the runner", before: 2.2, after: 2.4 },
      { field: "mass", label: "Mass", before: 412, after: 418 },
    ],
    format: (value: unknown, change: FieldChange) =>
      `${String(value)} ${change.field === "mass" ? "g" : "mm"}`,
  },
};

/** A save that changed nothing. */
export const NoChanges: Story = { args: { changes: [] } };
