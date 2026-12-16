// The launcher's apps (CT-REG-002): the intersection of the server's list
// (what the user may see) and this build's registry (what the portal can
// render), in the server's order. Installed but not built, or built but not
// permitted: not shown. With them, the ids of the user's recent apps, kept
// in their account.
import { onMounted, ref } from "vue";

import { listApps } from "../api/launcher.api";
import type { AppOut } from "../api/launcher.api.types";

export function useApps(built: readonly { id: string }[]) {
  const apps = ref<AppOut[]>([]);
  const recentIds = ref<string[]>([]);
  const loading = ref(true);
  const failed = ref(false);

  async function load(): Promise<void> {
    loading.value = true;
    failed.value = false;
    try {
      const ids = new Set(built.map((app) => app.id));
      const result = await listApps();
      apps.value = result.apps.filter((app) => ids.has(app.id));
      recentIds.value = result.recent;
    } catch {
      failed.value = true;
    } finally {
      loading.value = false;
    }
  }

  onMounted(load);
  return { apps, recentIds, loading, failed, load };
}
