<script setup lang="ts">
// The app's one toast region (09.02.2), at the root: a labelled region
// "Notifications" in one corner (or centre) per app, 16 from the edges, 8
// between toasts, newest first. At most 3 show, then "+n more" with "Show
// all"; on phones one, at the bottom, full width less 8, above the tab bar
// (--toast-bottom-offset, set by the shell). Toasts never take focus; F6
// moves focus into the region and back. Each toast is announced when it
// appears: politely, errors assertively. Enter 200 (slide from the edge),
// the others move in 160, leave 160; reduced motion: fade only. The region
// stays usable while a dialog is open.
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { Button } from "@shared/components/primitives";
import {
  announce,
  dismissToast,
  tabbables,
  usePhone,
  useToasts,
  type Toast as ToastItem,
} from "@shared/composables";

import { Toast, type ToastCut } from "../Toast";

import type { ToastRegionProps } from "./ToastRegion.types";

const props = withDefaults(defineProps<ToastRegionProps>(), {
  position: "top-left",
  cut: false,
});

const { t } = useI18n();
const phone = usePhone();
const toasts = useToasts();
const region = ref<HTMLElement>();
const expanded = ref(false);

const limit = computed(() => (phone.value ? 1 : 3));
const shown = computed<readonly ToastItem[]>(() =>
  expanded.value ? toasts : toasts.slice(0, limit.value),
);
const more = computed(() => toasts.length - shown.value.length);
const cut = computed<ToastCut | undefined>(() => {
  if (!props.cut) return undefined;
  return props.position.endsWith("right") ? "left" : "right";
});

watch(
  () => toasts.length,
  (length) => {
    if (length <= limit.value) expanded.value = false;
  },
);

// Announce each new toast once.
const announced = new Set<number>();
watch(
  () => toasts.map((toast) => toast.id),
  () => {
    for (const toast of toasts) {
      if (announced.has(toast.id)) continue;
      announced.add(toast.id);
      const text = toast.detail ? `${toast.summary} ${toast.detail}` : toast.summary;
      announce(text, { politeness: toast.severity === "danger" ? "assertive" : "polite" });
    }
  },
  { immediate: true },
);

// F6: into the region and back (after any other F6 handler).
let returnTo: HTMLElement | null = null;
function onKeydown(event: KeyboardEvent): void {
  if (event.key !== "F6" || event.defaultPrevented || !region.value) return;
  const inside = region.value.contains(document.activeElement);
  if (inside) {
    event.preventDefault();
    returnTo?.focus();
    return;
  }
  const first = tabbables(region.value)[0];
  if (!first) return;
  event.preventDefault();
  returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  first.focus();
}

onMounted(() => window.addEventListener("keydown", onKeydown));
onBeforeUnmount(() => window.removeEventListener("keydown", onKeydown));
</script>

<template>
  <Teleport to="body">
    <section
      ref="region"
      class="toast-region"
      :aria-label="t('common.toast.region')"
      :data-position="props.position"
      :data-expanded="expanded || undefined"
      data-inert-exempt
    >
      <TransitionGroup name="toast" tag="ol" class="toast-list">
        <li v-for="toast in shown" :key="toast.id" class="toast-item">
          <Toast :toast="toast" :cut="cut" @dismiss="dismissToast(toast.id)" />
        </li>
        <li v-if="more > 0 || expanded" key="more" class="toast-more">
          <span v-if="more > 0" class="toast-more-count">{{
            t("common.toast.more", { count: more })
          }}</span>
          <Button
            :label="expanded ? t('common.toast.showFewer') : t('common.toast.showAll')"
            fill="link"
            size="s"
            @click="expanded = !expanded"
          />
        </li>
      </TransitionGroup>
    </section>
  </Teleport>
</template>

<style scoped lang="scss" src="./ToastRegion.scss"></style>
