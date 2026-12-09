import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";

/** The tone of the question: danger for destructive actions, the accent otherwise. */
export type ConfirmDialogTone = "primary" | "danger";

export interface ConfirmDialogProps {
  /** Shown (v-model:open). */
  open?: boolean;
  /** The question: "Delete 3 purchase orders?". */
  title: string;
  /** What will happen, one or two sentences. */
  message: string;
  /** The verb that repeats the action: "Delete", "Release". */
  confirmLabel: string;
  /** Default: "Cancel". */
  cancelLabel?: string;
  tone?: ConfirmDialogTone;
  /** Default: warning for danger, help otherwise; false for none. */
  icon?: IconName | false;
  /** Irreversible actions only: the text to type before the action unlocks ("TCF-INL-0420"). */
  typeToConfirm?: string;
  /** Offer "Don't ask again today". */
  dontAsk?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "cancel" | "confirm" | "form" | "loading">;
}

/** What the user answered: only given when they confirmed. */
export interface ConfirmResult {
  confirmed: true;
  /** "Don't ask again today" was ticked. */
  dontAsk: boolean;
}
