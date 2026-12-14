import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";

/** The tone of the question: danger for removal, the accent otherwise. */
export type ConfirmTone = "primary" | "danger";

export interface ConfirmPopupProps {
  /** Shown (v-model:open). */
  open?: boolean;
  /** The question, at most two lines: "Delete TCF-INL-0425 from this list?". */
  message: string;
  /** The verb that repeats the action: "Delete", "Reset". */
  confirmLabel: string;
  /** Default: "Cancel". */
  cancelLabel?: string;
  tone?: ConfirmTone;
  /** Default: warning for danger, help otherwise; false for none. */
  icon?: IconName | false;
  /** The trigger element, when there is no trigger slot. */
  anchor?: HTMLElement | null;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "cancel" | "close" | "loading">;
}
