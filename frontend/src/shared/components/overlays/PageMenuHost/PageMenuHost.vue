<script setup lang="ts">
// The host of the global context menu (07.03.2), mounted once by the app
// (App.vue) and the Storybook preview. It does nothing until an app turns
// the menu on (enablePageMenu): then a right-click on the page that no
// target claimed opens "This page" and "Anywhere" at the pointer, and
// Shift+F10 or the Menu key open it at the focused element. The browser's
// menu stays for Shift+right-click, text fields and selected text. Not on
// phones: page actions live in the title bar's more menu there.
import { computed, onBeforeUnmount, ref, shallowRef, watch } from "vue";

import { usePhone, useTexts } from "@shared/composables";

import { pageGroups, pageMenuState, wantsBrowserMenu } from "../ContextMenu/page-menu";
import Menu from "../Menu/Menu.vue";

import type { PageMenuHostProps } from "./PageMenuHost.types";

const props = defineProps<PageMenuHostProps>();

const { t } = useTexts(() => props.texts);
const phone = usePhone();
const open = ref(false);
const point = shallowRef<{ x: number; y: number } | null>(null);
const anchor = shallowRef<HTMLElement | null>(null);
const returnFocus = shallowRef<HTMLElement | null>(null);
const focus = ref<"first" | "menu">("menu");

const active = computed(() => pageMenuState.enabled && !phone.value);
const items = computed(() =>
  pageGroups(t("common.contextMenu.thisPage"), t("common.contextMenu.anywhere")),
);

function onContextmenu(event: MouseEvent): void {
  if (event.defaultPrevented || wantsBrowserMenu(event) || !items.value.length) return;
  event.preventDefault();
  anchor.value = null;
  point.value = { x: event.clientX, y: event.clientY };
  returnFocus.value = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  focus.value = "menu";
  open.value = true;
}

function onKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented || !items.value.length) return;
  if (!(event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey))) return;
  if ((event.target as Element | null)?.closest("input, textarea, [contenteditable]")) return;
  event.preventDefault();
  const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  point.value = focused && focused !== document.body ? null : { x: 0, y: 0 };
  anchor.value = focused && focused !== document.body ? focused : null;
  returnFocus.value = focused;
  focus.value = "first";
  open.value = true;
}

function listen(on: boolean): void {
  if (on) {
    document.addEventListener("contextmenu", onContextmenu);
    document.addEventListener("keydown", onKeydown);
  } else {
    document.removeEventListener("contextmenu", onContextmenu);
    document.removeEventListener("keydown", onKeydown);
    open.value = false;
  }
}

watch(active, listen, { immediate: true });
onBeforeUnmount(() => listen(false));
</script>

<template>
  <Menu
    v-if="active"
    v-model:open="open"
    :focus="focus"
    :items="items"
    :label="t('common.contextMenu.label')"
    :point="point"
    :anchor="anchor"
    :return-focus="returnFocus"
    no-sheet
  />
</template>
