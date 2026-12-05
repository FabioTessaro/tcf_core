import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { BottomNav, MenuBar, SideBar, TitleBar } from "@shared/components/navigation";

import PageShell from "./PageShell.vue";

const meta = {
  title: "Layout/PageShell",
  component: PageShell,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: { mainLabel: "Parts", detailLabel: "TCF-INL-0420", detail: true },
} satisfies Meta<typeof PageShell>;

export default meta;
type Story = StoryObj<typeof meta>;

const sections = [
  {
    label: "Work",
    items: [
      { label: "Dashboard", icon: "dashboard", to: "/" },
      { label: "Parts", icon: "inventory_2", to: "/parts", badge: 4 },
      { label: "Orders", icon: "list_alt", to: "/orders" },
      { label: "Plants", icon: "factory", to: "/plants" },
    ],
  },
] as const;

/**
 * The whole frame: skip link, header, side bar (a rail on tablets), main and
 * the detail panel (docked from 1280, a drawer below). Switch the viewport
 * to see phones get the title bar, the drawer, the bottom navigation and the
 * detail as its own screen.
 */
export const Default: Story = {
  render: (args) => ({
    components: { PageShell, MenuBar, SideBar, TitleBar, BottomNav },
    setup: () => ({
      args,
      detail: ref(args.detail),
      drawer: ref(false),
      sections,
      menus: [
        { label: "File", items: [{ label: "New part" }, { label: "Import" }] },
        { label: "View", items: [{ label: "Compact" }, { label: "Comfortable" }] },
      ],
    }),
    template: `
      <PageShell v-bind="args" v-model:detail="detail">
        <template #header><MenuBar :menus="menus" label="Parts app"><template #brand><strong class="type-body-strong">TCF Parts</strong></template></MenuBar></template>
        <template #phone-header="{ detailScreen }">
          <TitleBar v-if="detailScreen" variant="detail" title="TCF-INL-0420" subtitle="Plenum, upper" back-label="Parts" @back="detail = false" />
          <TitleBar v-else title="Parts" leading="menu" :actions="[{ label: 'Search', icon: 'search' }]" @menu="drawer = true" />
        </template>
        <template #nav="{ tablet }">
          <SideBar :sections="sections" label="Parts app" current="Parts" :collapsed="tablet" v-model:drawer="drawer" />
        </template>
        <div style="padding: var(--space-4)">
          <h1 class="type-page-title">Parts</h1>
          <button class="type-body" @click="detail = !detail">Toggle details</button>
          <p v-for="n in 30" :key="n" class="type-body">TCF-INL-04{{ 10 + n }} · Plenum</p>
        </div>
        <template #detail><div style="padding: var(--space-4)"><h2 class="type-section-title">TCF-INL-0420</h2><p class="type-body">Plenum, upper</p></div></template>
        <template #bottom><BottomNav :items="sections[0].items" label="Main" current="Parts" /></template>
      </PageShell>`,
  }),
};
