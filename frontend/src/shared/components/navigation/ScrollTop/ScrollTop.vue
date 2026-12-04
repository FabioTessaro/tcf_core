<script setup lang="ts">
// Scroll top (03.13): a button that returns a long page, or a scroll area,
// to the top. It appears only after two screen heights of scrolling and
// leaves again within one screen of the top. Page: an icon-only large
// contrast button in the bottom-right corner, 16 from the edges, above a
// speed dial or a bottom bar; area: small and outlined in its corner. It is
// a button named "Back to top"; after scrolling (smooth, instant with
// reduced motion) focus goes to the main heading. On phones it hides while
// the keyboard is open. Appears in 160 (fade, rise 8), hides in 120.
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { Button } from "@shared/components/primitives";
import { useKeyboardOpen, usePhone, useReducedMotion } from "@shared/composables";

import type { ScrollTopProps } from "./ScrollTop.types";

const props = withDefaults(defineProps<ScrollTopProps>(), {
  target: undefined,
  clearance: "none",
});

const { t } = useI18n();
const phone = usePhone();
const keyboard = useKeyboardOpen();
const reduced = useReducedMotion();

const shown = ref(false);
const inArea = computed(() => Boolean(props.target));

function metrics(): { top: number; screen: number } {
  const area = props.target;
  if (area) return { top: area.scrollTop, screen: area.clientHeight };
  return { top: window.scrollY, screen: window.innerHeight };
}

// Two screens down to appear, within one of the top to leave.
function update(): void {
  const { top, screen } = metrics();
  if (top > 2 * screen) shown.value = true;
  else if (top < screen) shown.value = false;
}

let bound: HTMLElement | Window | undefined;
function bind(): void {
  bound?.removeEventListener("scroll", update);
  bound = props.target ?? window;
  bound.addEventListener("scroll", update, { passive: true });
  update();
}
onMounted(bind);
watch(() => props.target, bind);
onBeforeUnmount(() => bound?.removeEventListener("scroll", update));

function mainHeading(): HTMLElement | null {
  const scope: ParentNode = props.target ?? document;
  return (
    scope.querySelector<HTMLElement>("main h1, h1") ??
    scope.querySelector<HTMLElement>("h2, h3") ??
    props.target ??
    null
  );
}

function backToTop(): void {
  const behavior: ScrollBehavior = reduced.value ? "auto" : "smooth";
  (props.target ?? window).scrollTo({ top: 0, behavior });
  const heading = mainHeading();
  if (!heading) return;
  if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
  heading.focus({ preventScroll: true });
}

const visible = computed(() => shown.value && !(phone.value && keyboard.value));
</script>

<template>
  <div class="scroll-top" :data-area="inArea || undefined" :data-clearance="props.clearance">
    <Transition name="scroll-top">
      <Button
        v-if="visible"
        :label="t('common.scrollTop')"
        icon="arrow_upward"
        icon-only
        :size="inArea ? 's' : 'l'"
        :severity="inArea ? 'secondary' : 'contrast'"
        :fill="inArea ? 'outlined' : 'solid'"
        @click="backToTop"
      />
    </Transition>
  </div>
</template>

<style scoped lang="scss" src="./ScrollTop.scss"></style>
