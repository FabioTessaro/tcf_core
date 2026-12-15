<script setup lang="ts">
// The launcher (portal root): the apps the user may open (CT-REG-002), A to
// Z by name in the user's language, under the few opened last (Recent);
// with a loading placeholder, an error with a retry, and an empty state.
//
// Desktop and tablet: the header is a band with the pattern past the 10°
// line, the apps are wide tiles, each numbered in an accent tab with a
// slanted edge that runs the tile's width under the pointer. Phones: a
// plain header and a numbered index list under lines. Rows and tiles ripple
// when pressed (v-ripple, 01.13.3).
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { apps as built } from "virtual:portal-registry";

import { Message, Skeleton, SkeletonShape } from "@shared/components/feedback";
import { Icon, TrianglePattern } from "@shared/components/primitives";
import { useMediaQuery } from "@shared/composables";
import { phoneQuery } from "@shared/constants";
import { vRipple } from "@shared/directives";
import { boot } from "@shared/frappe";

import { recordOpened } from "../../api/launcher.api";
import { sortApps } from "../../composables/sort-apps";
import { useApps } from "../../composables/useApps";
import { useRecentApps } from "../../composables/useRecentApps";

const { t, locale } = useI18n();
const phone = useMediaQuery(phoneQuery);
const { apps, recentIds, loading, failed, load } = useApps(built.map((app) => app.manifest));

const sorted = computed(() => sortApps(apps.value, (app) => t(app.title), locale.value));
const { recent, record } = useRecentApps(recentIds, apps, (id) => recordOpened({ id }));

// Recent only beside a list long enough to need it.
const sections = computed(() =>
  recent.value.length && sorted.value.length > recent.value.length
    ? [
        { key: "recent", title: t("tcf_core.launcher.sections.recent"), apps: recent.value },
        { key: "all", title: t("tcf_core.launcher.sections.all"), apps: sorted.value },
      ]
    : [{ key: "all", title: "", apps: sorted.value }],
);

const firstName = (boot.session?.full_name ?? "").split(" ")[0] ?? "";
const index = (n: number) => String(n + 1).padStart(2, "0");
</script>

<template>
  <section class="launcher-view" aria-labelledby="launcher-title">
    <header class="launcher-head">
      <div class="launcher-head-art" aria-hidden="true">
        <div class="launcher-head-art-fill"><TrianglePattern /></div>
      </div>
      <div class="launcher-head-words">
        <p class="launcher-kicker">
          <span class="launcher-slash" aria-hidden="true">/</span>
          {{ t("tcf_core.launcher.kicker") }}
        </p>
        <h1 id="launcher-title" class="launcher-title">{{ t("tcf_core.launcher.heading") }}</h1>
        <p v-if="firstName" class="launcher-greeting">
          {{ t("tcf_core.launcher.greeting", { name: firstName }) }}
        </p>
      </div>
    </header>

    <Message
      v-if="failed"
      severity="danger"
      :text="t('tcf_core.launcher.error')"
      :action="{ label: t('tcf_core.launcher.retry'), run: load }"
    />

    <Skeleton :loading="loading">
      <template #placeholder>
        <div class="launcher-placeholder">
          <SkeletonShape v-for="n in 4" :key="n" shape="block" height="var(--size-option-rich)" />
        </div>
      </template>

      <div v-if="!sorted.length && !failed" class="launcher-empty">
        <Icon name="apps" size="3xl" />
        <h2 class="launcher-empty-title">{{ t("tcf_core.launcher.empty.title") }}</h2>
        <p class="launcher-empty-text">{{ t("tcf_core.launcher.empty.text") }}</p>
      </div>

      <div v-else class="launcher-sections">
        <section
          v-for="section in sections"
          :key="section.key"
          class="launcher-section"
          :data-section="section.key"
          :aria-labelledby="section.title ? `launcher-${section.key}` : undefined"
        >
          <h2 v-if="section.title" :id="`launcher-${section.key}`" class="launcher-section-title">
            {{ section.title }}
          </h2>
          <ul class="launcher-apps" :aria-label="section.title || t('tcf_core.launcher.heading')">
            <li v-for="(app, n) in section.apps" :key="app.id">
              <RouterLink v-ripple class="launcher-app" :to="app.route" @click="record(app.id)">
                <span class="launcher-app-index" aria-hidden="true">{{ index(n) }}</span>
                <span class="launcher-app-icon">
                  <Icon :name="app.icon as never" :size="phone ? 'l' : '2xl'" />
                </span>
                <span class="launcher-app-title">{{ t(app.title) }}</span>
                <Icon class="launcher-app-go" name="chevron_right" size="m" />
              </RouterLink>
            </li>
          </ul>
        </section>
      </div>
    </Skeleton>
  </section>
</template>

<style scoped lang="scss" src="./LauncherView.scss"></style>
