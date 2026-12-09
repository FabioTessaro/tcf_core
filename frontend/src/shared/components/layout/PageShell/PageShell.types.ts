import type { TextOverrides } from "@shared/i18n";

export interface PageShellProps {
  /** Names the main region (the page's title is better). */
  mainLabel?: string;
  /** The detail panel is shown (v-model:detail): docked from 1280, a drawer below, its own screen on phones. */
  detail?: boolean;
  /** Names the detail panel: the record it shows. */
  detailLabel?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "loading" | "pageShell">;
}

/** What the slots get, to adapt their content. */
export interface PageShellScope {
  phone: boolean;
  /** 641–1024: give the side bar its rail. */
  tablet: boolean;
  /** Phones with the detail open: it is the screen; the title bar shows back. */
  detailScreen: boolean;
}
