import type { TextOverrides } from "@shared/i18n";
import type { Placement } from "@shared/composables";

export interface PopoverProps {
  /** Shown (v-model:open). */
  open?: boolean;
  /** The one heading; it names the popover (and the sheet on phones). */
  title?: string;
  /** Without a visible title: the popover's name. */
  label?: string;
  /** Preferred placement (default bottom-start); it flips and shifts to stay in view. */
  placement?: Placement;
  /** alertdialog for confirmations (ConfirmPopup); dialog otherwise. */
  role?: "dialog" | "alertdialog";
  /** Moves focus here on open instead of the first control. */
  initialFocus?: () => HTMLElement | null | undefined;
  /** The trigger element, when there is no trigger slot. */
  anchor?: HTMLElement | null;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "loading">;
}

/** What the trigger slot binds on its control. */
export interface PopoverTriggerProps {
  ref: (element: unknown) => void;
  "aria-haspopup": "dialog";
  "aria-expanded": boolean;
  "aria-controls": string;
  onClick: () => void;
}
