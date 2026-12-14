<script setup lang="ts">
// Activity feed (10.07.2–3): a timeline of people and system events,
// newest first, grouped by day under sticky headers (10 / 700 caps). The
// marker is the person's avatar or, for system events, an icon on
// surface-2; times are mono. A comment shows as a quote (surface-2, 8 · 10).
// "Earlier" is a text button that loads older entries; an optional comment
// box ends the feed (sticking to the bottom on phones). New entries fade
// in 8 px down (160) and are announced politely. Phones: pull to refresh,
// and a Refresh button in the header (with the header slot's filters).
// role feed with one article per entry.
import { computed, nextTick, ref, watch } from "vue";

import { announce, useFieldId, usePhone, usePullToRefresh, useTexts } from "@shared/composables";

import { Avatar } from "../../primitives/Avatar";
import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";
import { Spinner } from "../../primitives/Spinner";

import type { ActivityFeedProps, FeedEntry } from "./ActivityFeed.types";

const props = withDefaults(defineProps<ActivityFeedProps>(), {
  hasEarlier: false,
  loading: false,
  refreshable: false,
  commentable: false,
  user: undefined,
  maxHeight: undefined,
});

const emit = defineEmits<{
  earlier: [];
  /** Refresh; resolve the promise passed when done (the spinner shows until then). */
  refresh: [done: () => void];
  comment: [text: string];
}>();

defineSlots<{
  /** Filters and actions above the feed. */
  header?(): unknown;
  /** A custom line for an entry. */
  entry?(props: { entry: FeedEntry }): unknown;
}>();

const { t } = useTexts(() => props.texts);
const phone = usePhone();
const id = useFieldId("feed");
const scroller = ref<HTMLElement>();

const groups = computed(() => {
  const result: { day: string; entries: { entry: FeedEntry; index: number }[] }[] = [];
  props.entries.forEach((entry, index) => {
    const last = result.at(-1);
    if (last?.day === entry.day) last.entries.push({ entry, index });
    else result.push({ day: entry.day, entries: [{ entry, index }] });
  });
  return result;
});

// New entries on top: announced politely and faded in.
const fresh = ref(new Set<FeedEntry["key"]>());
watch(
  () => props.entries.map((entry) => entry.key),
  (keys, before) => {
    if (!before?.length) return;
    const known = new Set(before);
    const added = props.entries.filter((entry) => !known.has(entry.key));
    const newest = before.at(0);
    const onTop = added.filter((entry) => keys.indexOf(entry.key) < keys.indexOf(newest ?? ""));
    fresh.value = new Set(onTop.map((entry) => entry.key));
    for (const entry of onTop) {
      announce(
        t("common.feed.new", {
          entry: [entry.actor?.name ?? t("common.feed.system"), entry.action, entry.object]
            .filter(Boolean)
            .join(" "),
        }),
        { key: id, interval: 5000 },
      );
    }
  },
);

// Refresh: pull on phones, the button anywhere.
const pull = usePullToRefresh(
  computed(() =>
    props.maxHeight
      ? scroller.value
      : ((document.scrollingElement as HTMLElement | null) ?? undefined),
  ),
  {
    enabled: () => props.refreshable && phone.value,
    onRefresh: () => new Promise<void>((resolve) => emit("refresh", resolve)),
  },
);

// The one progress mark while refreshing: on desktop the header button turns
// into a spinner in place (the list does not move); on phones, where the
// refresh is a pull, the spinner above the list and the button hides. Focus
// comes back to the button when the refresh is done.
async function refresh(event: MouseEvent): Promise<void> {
  const button = event.currentTarget as HTMLElement | null;
  const focused = button === document.activeElement;
  await pull.refresh();
  await nextTick();
  if (focused) button?.focus();
}

const comment = ref("");
function send(): void {
  const text = comment.value.trim();
  if (!text) return;
  emit("comment", text);
  comment.value = "";
}

// Earlier: focus stays near the end, on the first older entry.
async function earlier(): Promise<void> {
  const count = props.entries.length;
  emit("earlier");
  const stop = watch(
    () => props.entries.length,
    async (length) => {
      if (length <= count) return;
      stop();
      await nextTick();
      scroller.value?.querySelectorAll<HTMLElement>("article").item(count)?.focus();
    },
  );
}
</script>

<template>
  <section class="activity-feed" :aria-labelledby="`${id}-label`" :data-phone="phone || undefined">
    <h2 :id="`${id}-label`" class="activity-feed-title">{{ props.ariaLabel }}</h2>
    <div v-if="$slots.header || props.refreshable" class="activity-feed-head">
      <slot name="header" />
      <Button
        v-if="props.refreshable"
        :label="t('common.feed.refresh')"
        icon="refresh"
        icon-only
        fill="text"
        severity="secondary"
        size="s"
        class="activity-feed-refresh"
        :loading="pull.refreshing.value && !phone"
        :data-hidden="(pull.refreshing.value && phone) || undefined"
        @click="refresh"
      />
    </div>
    <div
      ref="scroller"
      class="activity-feed-scroller"
      :style="{ maxHeight: props.maxHeight, '--feed-pull': `${pull.distance.value}px` }"
      :data-pulling="pull.distance.value > 0 || undefined"
      @touchstart.passive="pull.onTouchstart"
      @touchmove="pull.onTouchmove"
      @touchend="pull.onTouchend"
    >
      <div
        v-if="phone && (pull.distance.value || pull.refreshing.value)"
        class="activity-feed-pull"
      >
        <Spinner size="s" :immediate="true" :label="t('common.feed.refreshing')" />
      </div>
      <div
        class="activity-feed-list"
        role="feed"
        :aria-labelledby="`${id}-label`"
        :aria-busy="props.loading || pull.refreshing.value || undefined"
      >
        <div v-for="group in groups" :key="group.day" class="activity-feed-group" role="none">
          <!-- Inside a feed only articles may sit: the heading is drawn, and each entry reads its day. -->
          <h3 class="activity-feed-day" aria-hidden="true">
            <span>{{ group.day }}</span>
          </h3>
          <article
            v-for="{ entry, index } in group.entries"
            :key="entry.key"
            class="activity-feed-entry"
            tabindex="0"
            :aria-posinset="index + 1"
            :aria-setsize="props.hasEarlier ? -1 : props.entries.length"
            :aria-labelledby="`${id}-${entry.key}`"
            :data-fresh="fresh.has(entry.key) || undefined"
            :data-system="!entry.actor || undefined"
          >
            <div class="activity-feed-row">
              <span class="activity-feed-marker">
                <Avatar
                  v-if="entry.actor"
                  :name="entry.actor.name"
                  :src="entry.actor.avatar"
                  size="s"
                  decorative
                />
                <span v-else class="activity-feed-icon"
                  ><Icon :name="entry.icon ?? 'description'" size="m"
                /></span>
              </span>
              <div class="activity-feed-content">
                <slot name="entry" :entry="entry">
                  <p :id="`${id}-${entry.key}`" class="activity-feed-text">
                    <strong>{{ entry.actor?.name ?? t("common.feed.system") }}</strong>
                    {{ entry.action }}
                    <span v-if="entry.object" class="activity-feed-object">{{ entry.object }}</span>
                    <span class="activity-feed-sr">, {{ entry.day }} {{ entry.time }}</span>
                  </p>
                  <blockquote v-if="entry.comment" class="activity-feed-comment">
                    {{ entry.comment }}
                  </blockquote>
                </slot>
              </div>
              <span class="activity-feed-time" aria-hidden="true">{{ entry.time }}</span>
            </div>
          </article>
        </div>
      </div>
      <p v-if="!props.entries.length && !props.loading" class="activity-feed-empty">
        {{ t("common.feed.empty") }}
      </p>
      <div v-if="props.hasEarlier" class="activity-feed-earlier">
        <Button
          :label="t('common.feed.earlier')"
          fill="text"
          size="s"
          :loading="props.loading"
          @click="earlier"
        />
      </div>
    </div>
    <form v-if="props.commentable" class="activity-feed-compose" @submit.prevent="send">
      <Avatar
        v-if="props.user"
        :name="props.user.name"
        :src="props.user.avatar"
        size="s"
        decorative
      />
      <input
        v-model="comment"
        class="activity-feed-input"
        type="text"
        :aria-label="t('common.feed.comment')"
        :placeholder="t('common.feed.commentPlaceholder')"
      />
      <Button
        v-if="comment.trim()"
        :label="t('common.feed.send')"
        icon="send"
        icon-only
        size="s"
        type="submit"
      />
    </form>
  </section>
</template>

<style scoped lang="scss" src="./ActivityFeed.scss"></style>
