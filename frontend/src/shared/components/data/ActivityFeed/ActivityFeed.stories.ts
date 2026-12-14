import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import type { FeedEntry } from "./ActivityFeed.types";
import ActivityFeed from "./ActivityFeed.vue";

const entries: FeedEntry[] = [
  {
    key: 5,
    actor: { name: "M. Rossi" },
    action: "released",
    object: "Rev C",
    time: "10:42",
    day: "Today",
  },
  {
    key: 4,
    actor: { name: "L. Bianchi" },
    action: "commented",
    time: "09:15",
    day: "Today",
    comment: "Wall at the runner is now 2.4 mm. CT scan scheduled for Thursday.",
  },
  {
    key: 3,
    action: "attached",
    object: "INL-0420_C.step",
    icon: "attach_file",
    time: "08:03",
    day: "Today",
  },
  {
    key: 2,
    actor: { name: "G. Verdi" },
    action: "requested review of",
    object: "Rev C",
    time: "17:20",
    day: "Yesterday",
  },
  {
    key: 1,
    actor: { name: "M. Rossi" },
    action: "created",
    object: "INL-0420",
    time: "16:02",
    day: "Yesterday",
  },
];

const meta = {
  title: "Data/ActivityFeed",
  component: ActivityFeed,
  tags: ["autodocs"],
  args: { entries, ariaLabel: "Activity" },
  render: (args) => ({
    components: { ActivityFeed },
    setup: () => ({ args }),
    template: `<div style="max-width: 24rem; background: var(--color-surface); border: 1px solid var(--color-line)"><ActivityFeed v-bind="args" /></div>`,
  }),
} satisfies Meta<typeof ActivityFeed>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Avatars or icons as markers; newest first, grouped by day. */
export const Default: Story = {};

/** The comment box, Earlier, and Refresh (pull to refresh on phones). */
export const Interactive: Story = {
  args: {
    hasEarlier: true,
    refreshable: true,
    commentable: true,
    user: { name: "A. Conti" },
    maxHeight: "24rem",
  },
  render: (args) => ({
    components: { ActivityFeed },
    setup: () => {
      const list = ref<FeedEntry[]>([...entries]);
      const loading = ref(false);
      let next = 6;
      function comment(text: string) {
        list.value = [
          {
            key: next++,
            actor: { name: "A. Conti" },
            action: "commented",
            time: "11:05",
            day: "Today",
            comment: text,
          },
          ...list.value,
        ];
      }
      function earlier() {
        loading.value = true;
        setTimeout(() => {
          list.value = [
            ...list.value,
            {
              key: -next++,
              actor: { name: "G. Verdi" },
              action: "drafted",
              object: "Rev A",
              time: "09:00",
              day: "12 Sep",
            },
          ];
          loading.value = false;
        }, 800);
      }
      function refresh(done: () => void) {
        setTimeout(done, 1000);
      }
      return { args, list, loading, comment, earlier, refresh };
    },
    template: `<div style="max-width: 24rem; background: var(--color-surface); border: 1px solid var(--color-line)">
      <ActivityFeed v-bind="args" :entries="list" :loading="loading" @comment="comment" @earlier="earlier" @refresh="refresh" /></div>`,
  }),
};

/** Nothing yet. */
export const Empty: Story = { args: { entries: [] } };
