// The apps a user opened last from the launcher, newest first, at most
// RECENT_MAX. Kept in the user's account (the server holds the list and
// sends it with the apps): the same on every device. Shown only while still
// among APPS. Opening one moves it first at once and saves it; a failed save
// is not worth an error: the list is right again on the next visit. An app
// the user opens by its address does not count.
import { computed, type Ref } from "vue";

import type { AppOut } from "../api/launcher.api.types";

export const RECENT_MAX = 4;

export function useRecentApps(
  ids: Ref<string[]>,
  apps: Ref<readonly AppOut[]>,
  save: (id: string) => Promise<void>,
) {
  const recent = computed(() =>
    ids.value
      .map((id) => apps.value.find((app) => app.id === id))
      .filter((app): app is AppOut => app !== undefined)
      .slice(0, RECENT_MAX),
  );

  /** ID was opened: first in the list, then saved. */
  function record(id: string): void {
    ids.value = [id, ...ids.value.filter((other) => other !== id)].slice(0, RECENT_MAX);
    save(id).catch(() => undefined);
  }

  return { recent, record };
}
