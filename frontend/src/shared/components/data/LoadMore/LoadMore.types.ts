import type { TextOverrides } from "@shared/i18n";

export interface LoadMoreProps {
  /** Rows on screen. */
  shown: number;
  /** Rows there are. */
  total: number;
  /** Loading the next rows: the button shows its spinner. */
  loading?: boolean;
  /** A larger button: the default on phones (10.02.2). */
  size?: "s" | "m";
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "loading" | "paginator">;
}
