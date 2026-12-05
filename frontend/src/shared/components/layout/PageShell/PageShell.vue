<script setup lang="ts">
// Page shell (02.06): the frame of every portal page — navigation, the
// content and an optional detail panel; pages fill the content region and
// the shell never changes between them. A skip link is the first Tab stop
// (shown on focus) and jumps to main. Landmarks: the navigation's own nav,
// main for the content, aside for the detail panel. Only the content and
// the panel scroll, each on its own.
//
// Responsive (02.06.2): desktop has the side bar and the panel side by
// side; tablets give the side bar its rail (the slots get `tablet`). The
// detail panel (400, within 320–480) docks above 1280 px and is a drawer
// below; opening it moves focus to its title, closing returns it. Phones:
// the title bar on top (`phone-header`), the navigation in a drawer, the
// bottom navigation (`bottom`); the detail opens as its own screen in
// place of the content (`detailScreen`: the title bar shows back), never as
// a drawer. Main and the panel are F6 regions.
import { computed, nextTick, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { useMediaQuery, usePhone } from "@shared/composables";
import { dockQuery, tabletQuery } from "@shared/constants";

import { useF6Region } from "../../navigation/f6-regions";
import { Drawer } from "../../overlays/Drawer";

import type { PageShellProps, PageShellScope } from "./PageShell.types";

const props = withDefaults(defineProps<PageShellProps>(), {
  mainLabel: undefined,
  detail: false,
  detailLabel: undefined,
});

const emit = defineEmits<{ "update:detail": [open: boolean] }>();

const slots = defineSlots<{
  header?: (scope: PageShellScope) => unknown;
  /** Phones: the title bar (falls back to `header`). */
  "phone-header"?: (scope: PageShellScope) => unknown;
  nav?: (scope: PageShellScope) => unknown;
  default?: (scope: PageShellScope) => unknown;
  detail?: (scope: PageShellScope & { docked: boolean }) => unknown;
  /** Phones: the bottom navigation. */
  bottom?: (scope: PageShellScope) => unknown;
}>();

const { t } = useI18n();
const phone = usePhone();
const tablet = useMediaQuery(tabletQuery);
const wide = useMediaQuery(dockQuery);
const hasDetail = computed(() => Boolean(slots.detail));
const docked = computed(() => wide.value && !phone.value);
const screen = computed(() => phone.value && props.detail && hasDetail.value);
const scope = computed<PageShellScope>(() => ({
  phone: phone.value,
  tablet: tablet.value,
  detailScreen: screen.value,
}));
const detailName = computed(() => props.detailLabel ?? t("common.pageShell.detail"));

const main = ref<HTMLElement>();
const aside = ref<HTMLElement>();
useF6Region(main);
useF6Region(aside);

function skip(): void {
  main.value?.focus();
}

// Docked or as a screen: focus goes to the panel's title and comes back.
let returnTo: HTMLElement | null = null;
watch(
  () => props.detail && (docked.value || screen.value),
  async (open, was) => {
    if (open) {
      returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      await nextTick();
      const region = aside.value;
      const title = region?.querySelector<HTMLElement>("h1, h2, h3, h4");
      const target = title ?? region;
      if (target && !target.hasAttribute("tabindex")) target.tabIndex = -1;
      target?.focus();
    } else if (was) {
      if (returnTo?.isConnected) returnTo.focus();
      returnTo = null;
    }
  },
);
</script>

<template>
  <div
    class="page-shell"
    :data-phone="phone || undefined"
    :data-docked="(docked && props.detail) || undefined"
  >
    <a class="page-shell-skip" href="#" @click.prevent="skip">{{ t("common.pageShell.skip") }}</a>
    <div v-if="phone && ($slots['phone-header'] || $slots.header)" class="page-shell-header">
      <slot v-if="$slots['phone-header']" name="phone-header" v-bind="scope" />
      <slot v-else name="header" v-bind="scope" />
    </div>
    <div v-else-if="$slots.header" class="page-shell-header">
      <slot name="header" v-bind="scope" />
    </div>
    <div class="page-shell-body">
      <div v-if="$slots.nav" class="page-shell-nav"><slot name="nav" v-bind="scope" /></div>
      <main
        v-show="!screen"
        ref="main"
        class="page-shell-main"
        tabindex="-1"
        :aria-label="props.mainLabel ?? t('common.pageShell.main')"
      >
        <slot v-bind="scope" />
      </main>
      <aside
        v-if="(docked || screen) && props.detail && hasDetail"
        ref="aside"
        class="page-shell-detail"
        :data-screen="screen || undefined"
        :aria-label="detailName"
      >
        <slot name="detail" v-bind="scope" :docked="docked" />
      </aside>
    </div>
    <div v-if="phone && $slots.bottom && !screen" class="page-shell-bottom">
      <slot name="bottom" v-bind="scope" />
    </div>
    <Drawer
      v-if="!docked && !phone && hasDetail"
      :open="props.detail"
      :title="detailName"
      size="m"
      @update:open="emit('update:detail', $event)"
    >
      <slot name="detail" v-bind="scope" :docked="false" />
    </Drawer>
  </div>
</template>

<style scoped lang="scss" src="./PageShell.scss"></style>
