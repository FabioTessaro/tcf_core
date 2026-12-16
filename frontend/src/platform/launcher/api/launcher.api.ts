// The launcher's methods (guide 33, CT-REG-001): the only code of this
// feature talking to the backend (FE-STR-008).
import { call, type CallOptions } from "@shared/frappe";

import type { AppList, OpenedIn } from "./launcher.api.types";

/** The apps the current user may see, in declaration order, and their recent ones. */
export async function listApps(options: Pick<CallOptions, "signal"> = {}): Promise<AppList> {
  return call<AppList>("tcf_core.launcher.api.list_apps", undefined, options);
}

/** The user opened an app from the launcher: first among their recent apps. */
export async function recordOpened(data: OpenedIn): Promise<void> {
  await call("tcf_core.launcher.api.record_opened", { ...data }, { write: true });
}
