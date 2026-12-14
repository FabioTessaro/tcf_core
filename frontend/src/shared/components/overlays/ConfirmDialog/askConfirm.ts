// Ask a confirm dialog from code (through the dialog host). With a
// rememberKey and "Don't ask again today" ticked, the same question is not
// asked again on this device until the day changes: it resolves as
// confirmed at once.
import { openDialog } from "@shared/composables";

import type { ConfirmDialogProps, ConfirmResult } from "./ConfirmDialog.types";
import ConfirmDialog from "./ConfirmDialog.vue";

const storagePrefix = "tcf.confirm.";

const todayStamp = () => new Date().toLocaleDateString("sv");

function remembered(key: string): boolean {
  try {
    return window.localStorage.getItem(storagePrefix + key) === todayStamp();
  } catch {
    return false;
  }
}

function remember(key: string): void {
  try {
    window.localStorage.setItem(storagePrefix + key, todayStamp());
  } catch {
    // Storage off (private mode): the question is asked again.
  }
}

export interface AskConfirmOptions extends Omit<ConfirmDialogProps, "open"> {
  /** Names the question for "Don't ask again today" (shown only with a key). */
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
  try {
    const keys = Object.keys(window.localStorage).filter((key) => key.startsWith(storagePrefix));
    for (const key of keys) window.localStorage.removeItem(key);
  } catch {
    // Nothing stored.
  }
}
