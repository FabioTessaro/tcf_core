import type { Meta, StoryObj } from "@storybook/vue3-vite";

import Avatar from "./Avatar.vue";

const photo =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#8e9195"/><circle cx="20" cy="15" r="7" fill="#d1d3d4"/><rect x="8" y="26" width="24" height="14" fill="#d1d3d4"/></svg>',
  );

const meta = {
  title: "Primitives/Avatar",
  component: Avatar,
  tags: ["autodocs"],
  args: { name: "Anna Weber", size: "m" },
  argTypes: {
    size: { control: "inline-radio", options: ["xs", "s", "m", "l", "xl"] },
    presence: {
      control: "inline-radio",
      options: [undefined, "available", "busy", "away", "offline"],
    },
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 20, 24, 32, 40, 56; one letter below 24 px. */
export const Sizes: Story = {
  render: () => ({
    components: { Avatar },
    setup: () => ({ sizes: ["xs", "s", "m", "l", "xl"] as const }),
    template: `
      <div style="display: flex; gap: var(--space-4); align-items: end">
        <Avatar v-for="size in sizes" :key="size" name="Anna Weber" :size="size" />
      </div>`,
  }),
};

export const Content: Story = {
  render: () => ({
    components: { Avatar },
    setup: () => ({ photo }),
    template: `
      <div style="display: flex; gap: var(--space-4); align-items: center">
        <Avatar name="Anna Weber" size="l" />
        <Avatar name="Anna Weber" :src="photo" size="l" />
        <Avatar name="Machining team" icon="folder" size="l" />
        <Avatar name="Division colour" color="#193a9b" size="l" />
      </div>`,
  }),
};

/** A slanted square on the corner, announced as a word. */
export const Presence: Story = {
  render: () => ({
    components: { Avatar },
    setup: () => ({
      states: ["available", "busy", "away", "offline"] as const,
      photo,
    }),
    template: `
      <div style="display: flex; gap: var(--space-5); align-items: center">
        <Avatar v-for="p in states" :key="p" name="Anna Weber" size="l" :presence="p" />
        <Avatar name="Anna Weber" size="xl" presence="available" />
        <Avatar name="Anna Weber" size="xl" presence="busy" :src="photo" />
        <Avatar name="Anna Weber" size="s" presence="busy" />
      </div>`,
  }),
};

/** Beside a visible name the tile is decorative. */
export const WithName: Story = {
  render: () => ({
    components: { Avatar },
    template: `
      <span class="type-body" style="display: inline-flex; gap: var(--space-2); align-items: center">
        <Avatar name="Anna Weber" size="s" decorative /> Anna Weber
      </span>`,
  }),
};
