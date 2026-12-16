// Ask a confirm dialog from code (through the dialog host). With a
// rememberKey and "Don't ask again today" ticked, the same question is not
// asked again on this device, for this user, until the day changes: it
// resolves as confirmed at once. A device preference (FE-SDK-004) that only
// skips this dialog, never a permission check or a server-side step
// (FE-SDK-005).
import {
  forgetDevicePreferences,
  openDialog,
  readPreference,
  writePreference,
} from "@shared/composables";

import type { ConfirmDialogProps, ConfirmResult } from "./ConfirmDialog.types";
import ConfirmDialog from "./ConfirmDialog.vue";

const prefix = "tcf_core.confirm.";
const key = (rememberKey: string) => prefix + rememberKey.toLowerCase();

const todayStamp = () => new Date().toLocaleDateString("sv");

function remembered(rememberKey: string): boolean {
  return readPreference<string>(key(rememberKey), { scope: "device" }) === todayStamp();
}

function remember(rememberKey: string): void {
  writePreference(key(rememberKey), todayStamp(), { scope: "device" });
}

export interface AskConfirmOptions extends Omit<ConfirmDialogProps, "open"> {
  /**
   * Names the question for "Don't ask again today" (shown only with a key):
   * lower case letters, digits and dashes.
   */
  rememberKey?: string;
}

/** Resolves with the answer when confirmed, undefined when cancelled. */
export async function askConfirm(options: AskConfirmOptions): Promise<ConfirmResult | undefined> {
  const { rememberKey, ...props } = options;
  if (rememberKey && remembered(rememberKey)) return { confirmed: true, dontAsk: true };
  const result = await openDialog<ConfirmResult>(ConfirmDialog, {
    props: { ...props, dontAsk: rememberKey ? props.dontAsk !== false : Boolean(props.dontAsk) },
  });
  if (result?.dontAsk && rememberKey) remember(rememberKey);
  return result;
}

/** Forget every "Don't ask again today" (tests, sign-out). */
export function forgetConfirms(): void {
  forgetDevicePreferences(prefix);
}
