import type { TextOverrides } from "@shared/i18n";
import type { ButtonSeverity } from "@shared/components/primitives";

/** Widths 400 · 560 · 800 · 1040, or the viewport less 32 (editors). */
export type DialogSize = "s" | "m" | "l" | "xl" | "full";

/** Centre by default; top for search and command dialogs; a corner for a non-modal helper. */
export type DialogPosition = "center" | "top" | "top-right" | "bottom";

export interface DialogProps {
  /** Shown (v-model:open). */
  open: boolean;
  /** Names the task; the dialog is labelled by it. */
  title: string;
  /** A second line under the title: the object ("TCF-INL-0420 · Plenum, upper"). */
  subtitle?: string;
  size?: DialogSize;
  position?: DialogPosition;
  /** Move it by the header (desktop; mouse and keyboard). */
  draggable?: boolean;
  /** A header button switching to nearly the full screen (desktop). */
  maximizable?: boolean;
  /** Edge to edge, no scrim margin: editors and long tasks (always on phones). */
  fullScreen?: boolean;
  /** Blocks the page behind a scrim (default). Non-modal: never for destructive or blocking questions. */
  modal?: boolean;
  /** The body scrolls between a fixed header and footer (default), or the whole dialog with the page. */
  scroll?: "body" | "page";
  /** Show the × (default true). */
  closable?: boolean;
  /** Unsaved changes: dismissing asks first, in the footer. */
  dirty?: boolean;
  /** The primary action's label: the footer's main button (the app bar's on phones). */
  primaryLabel?: string;
  primarySeverity?: Extract<ButtonSeverity, "primary" | "danger" | "success">;
  primaryDisabled?: boolean;
  primaryLoading?: boolean;
  /** A Cancel button left of the primary, which dismisses. */
  cancelLabel?: string;
  /** Focus this on open instead of the first field or the primary. */
  initialFocus?: () => HTMLElement | null | undefined;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "dialog" | "loading" | "severity">;
}
