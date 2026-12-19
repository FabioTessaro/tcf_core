import type { TextOverrides } from "@shared/i18n";

export interface ConnectionBannerProps {
  /** The connection to the server is lost: show the banner (FE-CACHE-005). */
  offline: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "connection.lost": "…" }. */
  texts?: TextOverrides<"connection" | "severity">;
}
