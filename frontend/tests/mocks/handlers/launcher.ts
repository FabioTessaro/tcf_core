import { http, HttpResponse } from "msw";

import type { AppOut } from "@/platform/launcher/api/launcher.api.types";

// The launcher's app list and recent apps, and the account's language
// (core): the list is empty unless a test passes its own with appsHandler.
export function appsHandler(apps: AppOut[] = [], recent: string[] = []) {
  return http.get("/api/method/tcf_core.launcher.api.list_apps", () =>
    HttpResponse.json({ message: { apps, recent } }),
  );
}

export const launcherHandlers = [
  appsHandler(),
  http.post("/api/method/tcf_core.launcher.api.record_opened", () =>
    HttpResponse.json({ message: null }),
  ),
  http.post("/api/method/tcf_core.account.api.set_language", () =>
    HttpResponse.json({ message: null }),
  ),
];
