<script setup lang="ts">
// Button (04.01): runs an action (<button type="button">), or navigates
// styled as one (<a>: href, or a router link: to). Severity says what it
// does, fill how important it is; one solid button per area.
//
// States: hover and press from the shared state mixins, the 10° ripple on
// touch, the focus ring (following the cut on primary). Disabled with a
// reason stays focusable (aria-disabled) and shows the reason as a tooltip;
// loading locks the width, swaps the icon for a spinner and the label for
// its -ing form, ignores clicks and sets aria-busy; success shows a check
// and its label for 1.2 s, then hands v-model:success back. Icon-only
// buttons are named by their label, as aria-label and tooltip. A badge is
// part of the name ("Reviews, 3 pending").
import { computed, onBeforeUnmount, ref, watch, type ComponentPublicInstance } from "vue";
import { RouterLink } from "vue-router";

import { announce, useTexts } from "@shared/composables";
import { vRipple, vTooltip, type TooltipValue } from "@shared/directives";
import { tokenMs } from "@shared/utils";

import { Badge } from "../Badge";
import { Icon } from "../Icon";
import type { IconSize } from "../Icon";
import { Spinner } from "../Spinner";

import type { ButtonProps } from "./Button.types";

const props = withDefaults(defineProps<ButtonProps>(), {
  severity: "secondary",
  fill: "outlined",
  size: "m",
  shape: "square",
  icon: undefined,
  iconPosition: "start",
  iconOnly: false,
  type: "button",
  href: undefined,
  to: undefined,
  disabled: false,
  disabledReason: undefined,
  loading: false,
  loadingLabel: undefined,
  success: false,
  successLabel: undefined,
  badge: undefined,
  badgeLabel: undefined,
  raised: false,
  fullWidth: false,
  tooltip: undefined,
  shortcut: undefined,
  cut: undefined,
});

const emit = defineEmits<{
  click: [event: MouseEvent];
  /** The success confirmation ended. */
  "update:success": [value: boolean];
}>();

const { t } = useTexts(() => props.texts);

const root = ref<HTMLElement | ComponentPublicInstance>();
const element = (): HTMLElement | undefined => {
  const value = root.value;
  return value instanceof HTMLElement ? value : (value?.$el as HTMLElement | undefined);
};

const tag = computed(() => {
  if (props.to && !props.disabled) return RouterLink;
  return props.href || props.to ? "a" : "button";
});
const isButton = computed(() => tag.value === "button");
// Only the element that navigates gets a destination (a router link makes
// its own href; a disabled link has none).
const target = computed(() => {
  if (tag.value === RouterLink) return { to: props.to };
  if (tag.value === "a" && !props.disabled) return { href: props.href };
  return {};
});
// Disabled with a reason, or a disabled link: focusable, aria-disabled.
const softDisabled = computed(
  () => props.disabled && (Boolean(props.disabledReason) || !isButton.value),
);
const hardDisabled = computed(() => props.disabled && !softDisabled.value);

// --- Success ---------------------------------------------------------------------

const succeeded = ref(false);
let successTimer: ReturnType<typeof setTimeout> | undefined;

const hold = (): number => tokenMs("--delay-success-hold", 1200);

watch(
  () => props.success,
  (on) => {
    clearTimeout(successTimer);
    // Danger has no success state: the item leaves and a toast offers Undo.
    succeeded.value = on && props.severity !== "danger";
    if (!on) return;
    if (succeeded.value) announce(props.successLabel ?? props.label);
    successTimer = setTimeout(() => {
      succeeded.value = false;
      emit("update:success", false);
    }, hold());
  },
  { immediate: true },
);

// --- Loading: the width is locked ------------------------------------------------

const lockedWidth = ref<string>();
watch(
  () => props.loading,
  (loading) => {
    const width = element()?.getBoundingClientRect().width;
    lockedWidth.value = loading && width ? `${width}px` : undefined;
  },
  { flush: "pre" },
);

onBeforeUnmount(() => clearTimeout(successTimer));

// --- Content and name ---------------------------------------------------------------

const text = computed(() => {
  if (props.loading) return props.loadingLabel ?? props.label;
  if (succeeded.value) return props.successLabel ?? props.label;
  return props.label;
});

const iconSize = computed<IconSize>(() => ({ s: "s", m: "m", l: "l" })[props.size] as IconSize);
const leadingIcon = computed(() => (succeeded.value ? "check" : props.icon));

const badgeShown = computed(() =>
  typeof props.badge === "number" ? props.badge > 0 : props.badge === true,
);
const badgeKind = computed(() => (props.badge === true ? "dot" : "count"));
const badgeTone = computed(() => {
  if (props.iconOnly) return "danger";
  return props.fill === "solid" ? "on-solid" : "accent";
});
const badgeText = computed(() => {
  if (!badgeShown.value) return undefined;
  if (props.badgeLabel) return props.badgeLabel;
  return typeof props.badge === "number" ? String(props.badge) : undefined;
});

// Icon-only: the label (and the badge) as aria-label. Labelled buttons are
// named by their content: the visible label, then the badge's hidden text, so
// the name starts with what is seen (WCAG 2.5.3).
const ariaLabel = computed(() => {
  if (!props.iconOnly) return undefined;
  if (badgeText.value)
    return t("common.button.badge", { label: props.label, badge: badgeText.value });
  return props.label;
});

const tooltipValue = computed<TooltipValue>(() => {
  const text =
    props.tooltip ??
    (softDisabled.value ? props.disabledReason : undefined) ??
    (props.iconOnly ? props.label : undefined);
  return text ? { text, shortcut: props.shortcut } : null;
});

// The cut: primary solid and outlined, square labelled buttons only, unless
// a joined control decides (cut).
const cut = computed(
  () =>
    props.severity === "primary" &&
    (props.fill === "solid" || props.fill === "outlined") &&
    props.shape === "square" &&
    (props.cut ?? !props.iconOnly),
);

function onClick(event: MouseEvent): void {
  if (props.loading || props.disabled) {
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  emit("click", event);
}
</script>

<template>
  <component
    :is="tag"
    ref="root"
    v-ripple
    v-tooltip="tooltipValue"
    class="button"
    :type="isButton ? props.type : undefined"
    v-bind="target"
    :disabled="(isButton && hardDisabled) || undefined"
    :aria-disabled="softDisabled || undefined"
    :aria-busy="props.loading || undefined"
    :aria-label="ariaLabel"
    :data-severity="props.severity"
    :data-fill="props.fill"
    :data-size="props.size"
    :data-shape="props.shape"
    :data-cut="cut || undefined"
    :data-icon-only="props.iconOnly || undefined"
    :data-icon-position="props.iconPosition"
    :data-loading="props.loading || undefined"
    :data-success="succeeded || undefined"
    :data-raised="props.raised || undefined"
    :data-full-width="props.fullWidth || undefined"
    :style="lockedWidth ? { minWidth: lockedWidth } : undefined"
    @click="onClick"
  >
    <!-- Outlined cut and slanted buttons: the hover and pressed tint, clipped
      to the shape (::before draws their outline). -->
    <span
      v-if="props.fill === 'outlined' && (cut || props.shape === 'slanted')"
      class="button-shape"
      aria-hidden="true"
    />
    <Spinner
      v-if="props.loading"
      class="button-busy-in"
      size="s"
      tone="current"
      decorative
      immediate
    />
    <Icon
      v-else-if="leadingIcon && (props.iconPosition !== 'end' || succeeded || props.iconOnly)"
      :name="leadingIcon"
      :size="iconSize"
    />
    <span v-if="!props.iconOnly" class="button-label">{{ text }}</span>
    <Icon
      v-if="
        !props.loading &&
        !succeeded &&
        !props.iconOnly &&
        props.icon &&
        props.iconPosition === 'end'
      "
      :name="props.icon"
      :size="iconSize"
    />
    <span
      v-if="badgeShown"
      class="button-badge"
      :data-kind="badgeKind"
      :aria-hidden="props.iconOnly ? 'true' : undefined"
    >
      <Badge
        :kind="badgeKind"
        :count="typeof props.badge === 'number' ? props.badge : 0"
        :tone="badgeTone"
        :label="props.iconOnly ? undefined : badgeText"
      />
    </span>
  </component>
</template>

<style scoped lang="scss" src="./Button.scss"></style>
