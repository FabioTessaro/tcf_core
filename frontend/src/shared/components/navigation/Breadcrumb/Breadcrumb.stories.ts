import type { Meta, StoryObj } from "@storybook/vue3-vite";

import Breadcrumb from "./Breadcrumb.vue";

const meta = {
  title: "Navigation/Breadcrumb",
  component: Breadcrumb,
  tags: ["autodocs"],
  args: {
    separator: "slash",
    home: true,
    showIcons: false,
    small: false,
    mobile: "parent",
    items: [
      { label: "Parts", to: "/parts", icon: "inventory_2" },
      {
        label: "Inlet",
        to: "/parts/inlet",
        siblings: [
          { label: "Exhaust", to: "/parts/exhaust" },
          { label: "Cooling", to: "/parts/cooling" },
        ],
      },
      { label: "TCF-INL-0420", icon: "draft" },
    ],
  },
  argTypes: {
    separator: { control: "inline-radio", options: ["slash", "chevron"] },
    mobile: { control: "inline-radio", options: ["parent", "scroll"] },
  },
} satisfies Meta<typeof Breadcrumb>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The last item is the current page; a segment may list its siblings. Phones: a back link to the parent. */
export const Default: Story = {};

/** Past four levels the middle collapses into “…”. */
export const Collapsed: Story = {
  args: {
    separator: "chevron",
    items: ["Plants", "Turin", "Line 2", "Cell 4", "Printer 7", "Job 1182"].map(
      (label, i, all) => ({
        label,
        to: i < all.length - 1 ? `/${label.toLowerCase().replace(/\s/g, "-")}` : undefined,
      }),
    ),
  },
};

export const WithIcons: Story = { args: { showIcons: true, small: true } };
