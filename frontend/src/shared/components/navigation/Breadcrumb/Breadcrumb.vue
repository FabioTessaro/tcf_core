<script setup lang="ts">
// Breadcrumb (07.01): where the page sits, above its title and aligned with
// it. Links are accent (underlined on hover, 80); the current page is plain
// ink 600 text. Separators are a 1.5 × 12 slash at 10° (or a chevron), 8
// each side. Over four levels, or when there is no room, the trail
// collapses: the first and the last two stay, the rest open from "…"
// (labels never truncate). A level may list its siblings from a menu.
// nav "Breadcrumb" with an ordered list; aria-current="page" on the last;
// separators are hidden. On phones only the parent shows, as a back link,
// or the whole trail scrolls sideways ending at the current page.
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { RouterLink } from "vue-router";

import { usePhone } from "@shared/composables";

import { Icon } from "../../primitives/Icon";
import Menu from "../../overlays/Menu/Menu.vue";
import type { MenuItem } from "../../overlays/Menu/Menu.types";

import type { BreadcrumbItem, BreadcrumbProps } from "./Breadcrumb.types";

const props = withDefaults(defineProps<BreadcrumbProps>(), {
  separator: "slash",
  home: false,
  showIcons: false,
  small: false,
  mobile: "parent",
});

const { t } = useI18n();
const phone = usePhone();
const list = ref<HTMLElement>();
const noRoom = ref(false);

const collapsible = computed(() => props.items.length > 3);
const collapsed = computed(() => collapsible.value && (props.items.length > 4 || noRoom.value));

type Entry =
  { kind: "item"; item: BreadcrumbItem; index: number } | { kind: "more"; items: BreadcrumbItem[] };

const entries = computed<Entry[]>(() => {
  const all = props.items.map((item, index) => ({ kind: "item" as const, item, index }));
  if (!collapsed.value || phone.value) return all;
  const hidden = props.items.slice(1, -2);
  return [all[0], { kind: "more" as const, items: hidden }, ...all.slice(-2)].filter(
    (entry): entry is Entry => Boolean(entry),
  );
});

const moreItems = (items: BreadcrumbItem[]): MenuItem[] =>
  items.map((item) => ({ label: item.label, icon: item.icon, to: item.to, href: item.href }));

const isCurrent = (index: number) => index === props.items.length - 1;
const parent = computed(() => props.items.at(-2));
const parentLink = computed(() => (parent.value ? linkOf(parent.value) : null));

function measure(): void {
  const node = list.value;
  if (!node || phone.value) return;
  noRoom.value = false;
  void nextTick(() => {
    noRoom.value = node.scrollWidth > node.clientWidth + 1;
  });
}

onMounted(() => {
  measure();
  if (typeof ResizeObserver !== "undefined" && list.value?.parentElement)
    new ResizeObserver(measure).observe(list.value.parentElement);
});
watch(() => props.items, measure);

const scroller = ref<HTMLElement>();
watch(
  [phone, scroller],
  () =>
    void nextTick(() => {
      if (scroller.value) scroller.value.scrollLeft = scroller.value.scrollWidth;
    }),
  { immediate: true, flush: "post" },
);

function linkOf(item: BreadcrumbItem) {
  if (item.to) return { is: RouterLink, attrs: { to: item.to } };
  if (item.href) return { is: "a", attrs: { href: item.href } };
  return null;
}

const openMenu = ref<number | null>(null);
</script>

<template>
  <nav
    class="breadcrumb"
    :aria-label="t('common.breadcrumb.label')"
    :data-separator="props.separator"
    :data-small="props.small || undefined"
  >
    <!-- Phones: the parent as a back link. -->
    <template v-if="phone && props.mobile === 'parent'">
      <component
        :is="parentLink.is"
        v-if="parent && parentLink"
        v-bind="parentLink.attrs"
        class="breadcrumb-back"
      >
        <Icon name="arrow_back" size="s" />
        <span>{{ parent.label }}</span>
      </component>
    </template>

    <div v-else ref="scroller" class="breadcrumb-scroller" :data-scroll="phone || undefined">
      <ol ref="list" class="breadcrumb-list">
        <template
          v-for="(entry, position) in entries"
          :key="entry.kind === 'item' ? entry.index : 'more'"
        >
          <li class="breadcrumb-item">
            <span v-if="position > 0" class="breadcrumb-separator" aria-hidden="true">
              <Icon v-if="props.separator === 'chevron' || phone" name="chevron_right" size="s" />
            </span>
            <Menu
              v-if="entry.kind === 'more'"
              :items="moreItems(entry.items)"
              :label="t('common.breadcrumb.more')"
            >
              <template #trigger="{ props: trigger }">
                <button
                  v-bind="trigger"
                  type="button"
                  class="breadcrumb-more"
                  :aria-label="t('common.breadcrumb.more')"
                >
                  …
                </button>
              </template>
            </Menu>
            <template v-else>
              <span v-if="isCurrent(entry.index)" class="breadcrumb-current" aria-current="page">
                <Icon
                  v-if="props.showIcons && entry.item.icon && !phone"
                  :name="entry.item.icon"
                  size="s"
                />
                {{ entry.item.label }}
              </span>
              <component
                :is="linkOf(entry.item)?.is"
                v-else-if="linkOf(entry.item)"
                v-bind="linkOf(entry.item)?.attrs"
                class="breadcrumb-link"
                :aria-label="props.home && entry.index === 0 ? entry.item.label : undefined"
              >
                <Icon v-if="props.home && entry.index === 0" name="home" size="s" />
                <template v-else>
                  <Icon
                    v-if="props.showIcons && entry.item.icon && !phone"
                    :name="entry.item.icon"
                    size="s"
                  />
                  {{ entry.item.label }}
                </template>
              </component>
              <span v-else class="breadcrumb-text">{{ entry.item.label }}</span>
              <Menu
                v-if="entry.item.siblings?.length && !phone"
                :open="openMenu === entry.index"
                :items="entry.item.siblings"
                :label="t('common.breadcrumb.siblings', { label: entry.item.label })"
                @update:open="(open: boolean) => (openMenu = open ? entry.index : null)"
              >
                <template #trigger="{ props: trigger }">
                  <button
                    v-bind="trigger"
                    type="button"
                    class="breadcrumb-siblings"
                    :aria-label="t('common.breadcrumb.siblings', { label: entry.item.label })"
                  >
                    <Icon name="expand_more" size="s" />
                  </button>
                </template>
              </Menu>
            </template>
          </li>
        </template>
      </ol>
    </div>
  </nav>
</template>

<style scoped lang="scss" src="./Breadcrumb.scss"></style>
