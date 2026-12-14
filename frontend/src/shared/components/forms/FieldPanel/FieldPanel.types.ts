import type { TextOverrides } from "@shared/i18n";

export interface FieldPanelProps {
  /** Shown (v-model:open). */
  open: boolean;
  /** The field it drops from. */
  anchor: HTMLElement | null | undefined;
  /** On phones: a bottom sheet with this title (the field's label). */
  title?: string;
  /** Phones: a bottom sheet (default); off for suggestion lists, which stay under the field. */
  sheet?: boolean;
  /** At least as wide as the field (default true). */
  matchWidth?: boolean;
  /** As wide as its content needs, up to the screen less 16 each side (not 360): cascade columns, calendars. */
  wide?: boolean;
  /** Phones: the sheet's inner step; changing it slides the new one in (drill-downs). */
  step?: string | number;
  /** The panel's id. */
  id?: string;
  /** The panel's role, when it is not only a container of a listbox (dialog for pickers). */
  role?: "dialog";
  /** The dialog's name (with role). */
  label?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "loading">;
}
