<script setup lang="ts">
// Side bar (07.07): the portal's navigation down the side, 240 wide.
// Variants (07.07.1): default (full height, a 1 px edge), floating (8 from
// the edges with the menu shadow) and inset (on the shell, the content as a
// card). Header and footer 44 (phones 56); sections with labels; three
// levels; up to two hover actions per row.
//
// Collapse modes (07.07.2), remembered per user: a 48 icon rail whose
// groups open in flyouts, off-canvas, or none. Toggles: the header button,
// the edge rail (click; drag resizes 200–400 in steps of 8) and Ctrl/⌘+B.
// Off-canvas (07.07.3): push (the page reflows), slide (the page keeps its
// width and moves aside) or overlay (focus moves in and returns to the
// toggle; with a backdrop it is modal). Left or right. With several bars
// F6 moves between them (07.07.4).
//
// On phones (07.07.6) it is the drawer (NavDrawer, 85 % or the full screen;
// a swipe from the edge opens it), opened from the title bar's menu button
// (v-model:drawer); groups are accordions and hover actions move into a
// long-press sheet.
import {
  computed,
  getCurrentInstance,
  nextTick,
  onScopeDispose,
  provide,
  reactive,
  ref,
  watch,
} from "vue";
import { useI18n } from "vue-i18n";

import {
  registerHotkey,
  tabbables,
  useDismiss,
  useFocusTrap,
  useLongPress,
  usePersistedState,
  usePhone,
} from "@shared/composables";
import { vTooltip } from "@shared/directives";
import { tokenPx } from "@shared/utils";

import { Button } from "../../primitives/Button";
import Menu from "../../overlays/Menu/Menu.vue";
import type { MenuItem } from "../../overlays/Menu/Menu.types";
import { holdsCurrent, navKey } from "../nav-link";
import NavDrawer from "../NavDrawer/NavDrawer.vue";
import { useF6Region } from "../f6-regions";

import { sideBarKey } from "./side-bar-context";
import type { SideBarAction, SideBarLink, SideBarProps } from "./SideBar.types";
import SideBarTree from "./SideBarTree.vue";

const props = withDefaults(defineProps<SideBarProps>(), {
  bottom: () => [],
  current: undefined,
  variant: "default",
  collapsible: "rail",
  collapsed: undefined,
  side: "left",
  mode: "push",
  persist: undefined,
  shortcut: true,
  drawer: false,
  mobile: "drawer",
});

const emit = defineEmits<{
  "update:collapsed": [collapsed: boolean];
  "update:drawer": [open: boolean];
  navigate: [link: SideBarLink];
}>();

defineSlots<{
  /** The brand by default. */
  header?: (scope: { rail: boolean }) => unknown;
  /** Under the header: a search, a switcher. */
  top?: (scope: { rail: boolean }) => unknown;
  /** Between the sections and the bottom links: anything. */
  between?: (scope: { rail: boolean }) => unknown;
  /** The account, a status. */
  footer?: (scope: { rail: boolean }) => unknown;
}>();

const { t } = useI18n();
const uid = `side-bar-${getCurrentInstance()?.uid ?? 0}`;
const phone = usePhone();
const root = ref<HTMLElement>();
const toggleButton = ref<{ $el: HTMLElement }>();
useF6Region(root);

const key = (name: string) => (props.persist ? `sidebar:${props.persist}:${name}` : undefined);

// --- Collapsed, remembered ---------------------------------------------------------

const stored = usePersistedState(key("collapsed"), props.collapsed ?? false, {
  validate: (value): value is boolean => typeof value === "boolean",
});
watch(
  () => props.collapsed,
  (value) => {
    if (value !== undefined) stored.value = value;
  },
);
const collapsed = computed(() => props.collapsible !== "none" && stored.value);

function setCollapsed(value: boolean): void {
  if (props.collapsible === "none" || value === collapsed.value) return;
  stored.value = value;
  emit("update:collapsed", value);
}

function toggle(): void {
  if (phone.value) emit("update:drawer", !props.drawer);
  else setCollapsed(!collapsed.value);
}

const rail = computed(() => !phone.value && collapsed.value && props.collapsible === "rail");
const offcanvas = computed(
  () => !phone.value && collapsed.value && props.collapsible === "offcanvas",
);
const overlay = computed(
  () =>
    !phone.value &&
    props.collapsible === "offcanvas" &&
    props.mode === "overlay" &&
    !collapsed.value,
);
const modal = computed(() => overlay.value && props.backdrop);

// --- Overlay: focus moves in and returns; Escape and outside presses close ---------

const trap = useFocusTrap(root, { onEscape: () => setCollapsed(true) });
const dismiss = useDismiss(root, () => setCollapsed(true));
let returnTo: HTMLElement | null = null;

function landing(): HTMLElement | undefined {
  const region = root.value;
  if (!region) return undefined;
  return (
    region.querySelector<HTMLElement>('[aria-current="page"]') ??
    tabbables(region).at(0) ??
    undefined
  );
}

watch(
  overlay,
  async (open, was) => {
    if (open) {
      returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      await nextTick();
      if (modal.value) trap.activate();
      else dismiss.activate();
      landing()?.focus();
    } else {
      trap.deactivate();
      dismiss.deactivate();
      if (was && returnTo?.isConnected) returnTo.focus();
      returnTo = null;
    }
  },
  { immediate: true },
);

// --- Ctrl/⌘+B ----------------------------------------------------------------------

let unregister: (() => void) | undefined;
watch(
  () => props.shortcut && props.collapsible !== "none",
  (on) => {
    unregister?.();
    unregister = on
      ? registerHotkey({
          id: `side-bar:${uid}`,
          keys: ["mod", "b"],
          label: t("common.sideBar.toggle"),
          group: t("common.sideBar.group"),
          run: (event) => {
            event.preventDefault();
            toggle();
          },
        })
      : undefined;
  },
  { immediate: true },
);
onScopeDispose(() => unregister?.());

// --- The edge rail: click toggles, drag resizes --------------------------------------

const MIN = () => tokenPx("--width-sidebar-min", 200);
const MAX = () => tokenPx("--width-sidebar-max", 400);
const DEFAULT = () => tokenPx("--width-sidebar", 240);
const STEP = 8;
const width = usePersistedState<number | null>(key("width"), null, {
  validate: (value): value is number | null => value === null || typeof value === "number",
});
const clampWidth = (value: number) =>
  Math.round(Math.min(MAX(), Math.max(MIN(), value)) / STEP) * STEP;

const canResize = computed(() => props.resizable && !rail.value && !offcanvas.value);
const canToggle = computed(() => props.collapsible === "rail");

let drag: { start: number; from: number; moved: boolean } | undefined;
const resizing = ref(false);

function onEdgeDown(event: PointerEvent): void {
  if (event.button !== 0) return;
  event.preventDefault();
  (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  drag = {
    start: event.clientX,
    from: width.value ?? root.value?.offsetWidth ?? DEFAULT(),
    moved: false,
  };
}

function onEdgeMove(event: PointerEvent): void {
  if (!drag) return;
  const delta = (event.clientX - drag.start) * (props.side === "left" ? 1 : -1);
  if (!drag.moved && Math.abs(delta) < 4) return;
  drag.moved = true;
  if (!canResize.value) return;
  resizing.value = true;
  width.value = clampWidth(drag.from + delta);
}

function onEdgeUp(): void {
  if (drag && !drag.moved && canToggle.value) setCollapsed(!collapsed.value);
  drag = undefined;
  resizing.value = false;
}

function onEdgeKey(event: KeyboardEvent): void {
  if (event.key === "Enter" && canToggle.value) {
    event.preventDefault();
    setCollapsed(!collapsed.value);
    return;
  }
  if (!canResize.value) return;
  const now = width.value ?? DEFAULT();
  const grow = props.side === "left" ? 1 : -1;
  const step = event.shiftKey ? STEP * 4 : STEP;
  const next: Record<string, number> = {
    ArrowRight: now + step * grow,
    ArrowLeft: now - step * grow,
    Home: MIN(),
    End: MAX(),
  };
  const value = next[event.key];
  if (value === undefined) return;
  event.preventDefault();
  width.value = clampWidth(value);
}

const style = computed(() =>
  width.value !== null && !rail.value ? { "--side-bar-width": `${width.value}px` } : undefined,
);

// --- Open groups: the current page's parents start open; remembered ---------------

const savedGroups = usePersistedState<string[]>(key("groups"), [], {
  validate: (value): value is string[] =>
    Array.isArray(value) && value.every((entry) => typeof entry === "string"),
});
const open = reactive(new Set<string>(savedGroups.value));

function openAncestors(links: readonly SideBarLink[]): void {
  for (const link of links) {
    if (link.items?.length && holdsCurrent(link, props.current)) {
      open.add(navKey(link));
      openAncestors(link.items);
    }
  }
}

watch(
  () => [props.current, props.sections] as const,
  () => {
    for (const section of props.sections) openAncestors(section.items);
    openAncestors(props.bottom);
  },
  { immediate: true },
);
watch(open, () => (savedGroups.value = [...open]));

// --- Hover actions; on phones a long-press sheet -------------------------------------

function act(action: SideBarAction, link: SideBarLink): void {
  action.run?.(link);
}

function findLink(links: readonly SideBarLink[], wanted: string): SideBarLink | undefined {
  for (const link of links) {
    if (navKey(link) === wanted) return link;
    const inner = findLink(link.items ?? [], wanted);
    if (inner) return inner;
  }
  return undefined;
}

const sheetLink = ref<SideBarLink>();
const sheetAnchor = ref<HTMLElement | null>(null);
const sheetOpen = ref(false);
const sheetItems = computed<MenuItem[]>(() =>
  (sheetLink.value?.actions ?? []).map((action) => ({
    key: action.key ?? action.label,
    label: action.label,
    icon: action.icon,
    run: () => sheetLink.value && act(action, sheetLink.value),
  })),
);

const press = useLongPress((event) => {
  const row = (event.target as Element | null)?.closest<HTMLElement>("[data-actions]");
  const wanted = row?.dataset.actions;
  const link = wanted
    ? findLink([...props.sections.flatMap((section) => section.items), ...props.bottom], wanted)
    : undefined;
  if (!link) return;
  sheetLink.value = link;
  sheetAnchor.value = row ?? null;
  sheetOpen.value = true;
});

function onPressStart(event: PointerEvent): void {
  if ((event.target as Element | null)?.closest("[data-actions]")) press.onPointerdown(event);
}

// --- Phones: a swipe from the edge opens the drawer ---------------------------------

const EDGE = 20;
let swipe: { x: number; y: number } | undefined;

function onTouchStart(event: TouchEvent): void {
  const touch = event.touches.item(0);
  if (!touch || props.drawer) return;
  const fromEdge = props.side === "left" ? touch.clientX : window.innerWidth - touch.clientX;
  swipe = fromEdge <= EDGE ? { x: touch.clientX, y: touch.clientY } : undefined;
}

function onTouchMove(event: TouchEvent): void {
  const touch = event.touches.item(0);
  if (!swipe || !touch) return;
  const dx = (touch.clientX - swipe.x) * (props.side === "left" ? 1 : -1);
  if (Math.abs(touch.clientY - swipe.y) > Math.abs(dx)) swipe = undefined;
  else if (dx > EDGE * 2) {
    swipe = undefined;
    emit("update:drawer", true);
  }
}

watch(
  phone,
  (on) => {
    if (typeof window === "undefined") return;
    if (on) {
      window.addEventListener("touchstart", onTouchStart, { passive: true });
      window.addEventListener("touchmove", onTouchMove, { passive: true });
    } else {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
    }
  },
  { immediate: true },
);
onScopeDispose(() => {
  window.removeEventListener("touchstart", onTouchStart);
  window.removeEventListener("touchmove", onTouchMove);
});

provide(sideBarKey, {
  uid,
  current: computed(() => props.current),
  rail,
  phone: computed(() => phone.value),
  isOpen: (wanted) => open.has(wanted),
  toggle: (wanted) => {
    if (open.has(wanted)) open.delete(wanted);
    else open.add(wanted);
  },
  navigate: (link) => {
    emit("navigate", link);
    if (phone.value) emit("update:drawer", false);
    else if (overlay.value) setCollapsed(true);
  },
  act,
});

const toggleLabel = computed(() =>
  collapsed.value ? t("common.sideBar.expand") : t("common.sideBar.collapse"),
);
const toggleIcon = computed(() => {
  const opening = collapsed.value;
  if (props.side === "left") return opening ? "left_panel_open" : "left_panel_close";
  return opening ? "right_panel_open" : "right_panel_close";
});

defineExpose({ toggle, toggleButton });
</script>

<template>
  <template v-if="phone">
    <NavDrawer
      :open="props.drawer"
      :label="props.label"
      :position="props.side"
      :full="props.mobile === 'fullscreen'"
      initial-focus="first"
      @update:open="emit('update:drawer', $event)"
    >
      <template v-if="$slots.header" #header><slot name="header" :rail="false" /></template>
      <slot name="top" :rail="false" />
      <nav
        class="side-bar-nav"
        :aria-label="props.label"
        data-phone
        @pointerdown="onPressStart"
        @pointermove="press.onPointermove"
        @pointerup="press.onPointerup"
        @pointercancel="press.onPointercancel"
        @click.capture="press.onClick"
        @contextmenu="press.onContextmenu"
      >
        <section
          v-for="(section, index) in props.sections"
          :key="section.label ?? index"
          class="side-bar-section"
          :aria-label="section.label"
        >
          <p v-if="section.label" class="side-bar-heading" aria-hidden="true">
            {{ section.label }}
          </p>
          <SideBarTree :links="section.items" :level="1" />
        </section>
        <slot name="between" :rail="false" />
        <SideBarTree
          v-if="props.bottom.length"
          class="side-bar-bottom"
          :links="props.bottom"
          :level="1"
        />
      </nav>
      <template v-if="$slots.footer" #footer><slot name="footer" :rail="false" /></template>
    </NavDrawer>
    <Menu
      v-model:open="sheetOpen"
      :items="sheetItems"
      :label="sheetLink?.label ?? props.label"
      :anchor="sheetAnchor"
      focus="first"
    />
  </template>

  <template v-else>
    <div v-if="modal" class="side-bar-backdrop" aria-hidden="true" />
    <div
      ref="root"
      class="side-bar"
      :data-variant="props.variant"
      :data-side="props.side"
      :data-mode="props.collapsible === 'offcanvas' ? props.mode : undefined"
      :data-rail="rail || undefined"
      :data-offcanvas="offcanvas || undefined"
      :data-overlay="overlay || undefined"
      :data-resizing="resizing || undefined"
      :role="modal ? 'dialog' : undefined"
      :aria-modal="modal ? 'true' : undefined"
      :aria-label="modal ? props.label : undefined"
      :inert="offcanvas || undefined"
      :style="style"
    >
      <div v-if="$slots.header || props.collapsible !== 'none'" class="side-bar-header">
        <div class="side-bar-brand"><slot name="header" :rail="rail" /></div>
        <Button
          v-if="props.collapsible !== 'none'"
          ref="toggleButton"
          v-tooltip="{
            text: toggleLabel,
            shortcut: props.shortcut ? ['mod', 'b'] : undefined,
            placement: props.side === 'left' ? 'right' : 'left',
          }"
          class="side-bar-toggle"
          :label="toggleLabel"
          :icon="toggleIcon"
          icon-only
          fill="text"
          size="s"
          :aria-expanded="!collapsed"
          @click="setCollapsed(!collapsed)"
        />
      </div>
      <div v-if="$slots.top" class="side-bar-top"><slot name="top" :rail="rail" /></div>
      <nav class="side-bar-nav" :aria-label="props.label">
        <section
          v-for="(section, index) in props.sections"
          :key="section.label ?? index"
          class="side-bar-section"
          :aria-label="section.label"
        >
          <p v-if="section.label && !rail" class="side-bar-heading" aria-hidden="true">
            {{ section.label }}
          </p>
          <SideBarTree :links="section.items" :level="1" />
        </section>
        <div v-if="$slots.between" class="side-bar-between">
          <slot name="between" :rail="rail" />
        </div>
        <SideBarTree
          v-if="props.bottom.length"
          class="side-bar-bottom"
          :links="props.bottom"
          :level="1"
        />
      </nav>
      <div v-if="$slots.footer" class="side-bar-footer">
        <slot name="footer" :rail="rail" />
      </div>
      <div
        v-if="canResize"
        class="side-bar-edge"
        role="separator"
        tabindex="0"
        aria-orientation="vertical"
        :aria-label="t('common.sideBar.resize')"
        :aria-valuemin="MIN()"
        :aria-valuemax="MAX()"
        :aria-valuenow="width ?? DEFAULT()"
        @pointerdown="onEdgeDown"
        @pointermove="onEdgeMove"
        @pointerup="onEdgeUp"
        @pointercancel="onEdgeUp"
        @keydown="onEdgeKey"
        @dblclick="width = null"
      />
      <div
        v-else-if="canToggle"
        class="side-bar-edge"
        aria-hidden="true"
        @pointerdown="onEdgeDown"
        @pointermove="onEdgeMove"
        @pointerup="onEdgeUp"
        @pointercancel="onEdgeUp"
      />
    </div>
  </template>
</template>

<style scoped lang="scss" src="./SideBar.scss"></style>
