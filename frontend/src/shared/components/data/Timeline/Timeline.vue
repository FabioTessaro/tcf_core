<script setup lang="ts">
// Timeline (10.07.1–3): events in order along a line. The marker is the
// 10° slash, 10 × 14: filled for done, ringed (2 px) for the current step,
// outlined for what is still to come, filled danger for a failure. The
// line is 2, accent through what is done and the border colour ahead; it
// fills in 400. Dates mono 11, the current one accent; titles 12 / 600.
// Vertical layouts put the content left, right, alternating, or flip the
// dates to the opposite side; horizontal ones (up to six milestones) put
// titles under the line or alternate. Interactive events are buttons that
// open their detail in place (200); "Show n earlier" unfolds older ones.
// Phones: always vertical with content right of the line, rows at least
// 44; a horizontal timeline stays horizontal only with four steps or
// fewer, scrolling sideways with snap and opening on the current step;
// longer detail can open in a sheet.
// An ordered list; each event a list item with its state in words.
import { computed, nextTick, onMounted, ref, watch } from "vue";

import { useFieldId, usePhone, useTexts } from "@shared/composables";

import { BottomSheet } from "../../overlays/BottomSheet";
import { Icon } from "../../primitives/Icon";

import type { TimelineEvent, TimelineProps } from "./Timeline.types";

const props = withDefaults(defineProps<TimelineProps>(), {
  layout: "left",
  interactive: false,
  open: undefined,
  detailSheet: false,
  earlier: 0,
  ariaLabel: undefined,
});

const emit = defineEmits<{ "update:open": [keys: (string | number)[]] }>();

defineSlots<{
  /** The detail of an interactive event, shown when it opens. */
  detail?(props: { event: TimelineEvent }): unknown;
  /** Extra content under an event's title (any layout). */
  content?(props: { event: TimelineEvent }): unknown;
}>();

const { t } = useTexts(() => props.texts);
const phone = usePhone();
const id = useFieldId("timeline");
const list = ref<HTMLElement>();

const horizontal = computed(() => props.layout.startsWith("horizontal"));
/** Phones: vertical with content on the right, unless a short horizontal tracker. */
const layout = computed(() => {
  if (!phone.value) return props.layout;
  if (horizontal.value && props.events.length <= 4) return "horizontal";
  return "left";
});
const isHorizontal = computed(() => layout.value.startsWith("horizontal"));

const unfolded = ref(false);
const shown = computed(() =>
  unfolded.value || !props.earlier ? props.events : props.events.slice(props.earlier),
);

const ownOpen = ref(new Set(props.open ?? []));
watch(
  () => props.open,
  (value) => {
    if (value) ownOpen.value = new Set(value);
  },
);
const sheetEvent = ref<TimelineEvent>();

function toggle(event: TimelineEvent): void {
  if (phone.value && props.detailSheet) {
    sheetEvent.value = event;
    return;
  }
  const next = new Set(ownOpen.value);
  if (next.has(event.key)) next.delete(event.key);
  else next.add(event.key);
  ownOpen.value = next;
  emit("update:open", [...next]);
}

const stateOf = (event: TimelineEvent) => event.state ?? "upcoming";
/** The line after an event: accent when the event is done and so is the next, or the next is current. */
function lineDone(index: number): boolean {
  const next = shown.value.at(index + 1);
  const current = shown.value.at(index);
  if (!current || !next) return false;
  return stateOf(current) === "done" && stateOf(next) !== "upcoming";
}
const side = (index: number) =>
  layout.value === "alternate" || layout.value === "horizontal-alternate"
    ? index % 2
      ? "end"
      : "start"
    : undefined;

// Phones: a horizontal tracker opens on the current step.
onMounted(async () => {
  if (!isHorizontal.value || !phone.value) return;
  await nextTick();
  const element = list.value;
  const current = element?.querySelector<HTMLElement>("[data-state='current']");
  if (!element || !current || element.scrollWidth <= element.clientWidth) return;
  element.scrollLeft = current.offsetLeft - (element.clientWidth - current.offsetWidth) / 2;
});
</script>

<template>
  <div class="timeline" :data-layout="layout" :data-interactive="props.interactive || undefined">
    <button
      v-if="props.earlier && !unfolded"
      type="button"
      class="timeline-earlier"
      @click="unfolded = true"
    >
      <Icon name="expand_less" size="m" />
      {{ t("common.timeline.earlier", { count: props.earlier }, props.earlier) }}
    </button>
    <ol ref="list" class="timeline-list" :aria-label="props.ariaLabel">
      <li
        v-for="(event, index) in shown"
        :key="event.key"
        class="timeline-event"
        :data-state="stateOf(event)"
        :data-side="side(index)"
        :data-line-done="lineDone(index) || undefined"
        :data-last="index === shown.length - 1 || undefined"
        :aria-current="isHorizontal && stateOf(event) === 'current' ? 'step' : undefined"
      >
        <span v-if="event.date && (!props.interactive || isHorizontal)" class="timeline-date">{{
          event.date
        }}</span>
        <span class="timeline-track" aria-hidden="true">
          <span class="timeline-marker" />
        </span>
        <div class="timeline-body">
          <button
            v-if="props.interactive"
            :id="`${id}-${event.key}`"
            type="button"
            class="timeline-toggle"
            :aria-expanded="phone && props.detailSheet ? undefined : ownOpen.has(event.key)"
            :aria-controls="ownOpen.has(event.key) ? `${id}-${event.key}-detail` : undefined"
            :aria-haspopup="phone && props.detailSheet ? 'dialog' : undefined"
            @click="toggle(event)"
          >
            <span class="timeline-heading">
              <span class="timeline-title">{{ event.title }}</span>
              <span v-if="event.subtitle" class="timeline-subtitle">{{ event.subtitle }}</span>
            </span>
            <span v-if="event.date && !isHorizontal" class="timeline-date">{{ event.date }}</span>
            <Icon class="timeline-chevron" name="expand_more" size="m" />
            <span class="timeline-state">{{ t(`common.timeline.state.${stateOf(event)}`) }}</span>
          </button>
          <template v-else>
            <span class="timeline-title"
              >{{ event.title
              }}<span class="timeline-state"
                >, {{ t(`common.timeline.state.${stateOf(event)}`) }}</span
              ></span
            >
            <span v-if="event.subtitle" class="timeline-subtitle">{{ event.subtitle }}</span>
          </template>
          <slot name="content" :event="event" />
          <Transition name="timeline-detail">
            <div
              v-if="props.interactive && ownOpen.has(event.key) && !(phone && props.detailSheet)"
              :id="`${id}-${event.key}-detail`"
              class="timeline-detail"
              role="region"
              :aria-labelledby="`${id}-${event.key}`"
            >
              <slot name="detail" :event="event" />
            </div>
          </Transition>
        </div>
      </li>
    </ol>
    <BottomSheet
      v-if="props.interactive && props.detailSheet && phone"
      :open="Boolean(sheetEvent)"
      :title="sheetEvent?.title ?? ''"
      :subtitle="sheetEvent?.date"
      closable
      @update:open="(value: boolean) => (value ? undefined : (sheetEvent = undefined))"
    >
      <slot v-if="sheetEvent" name="detail" :event="sheetEvent" />
    </BottomSheet>
  </div>
</template>

<style scoped lang="scss" src="./Timeline.scss"></style>
