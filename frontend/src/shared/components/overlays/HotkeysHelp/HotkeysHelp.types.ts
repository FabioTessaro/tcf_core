import type { TextOverrides } from "@shared/i18n";

export interface HotkeysHelpProps {
  /** Shown (v-model:open); "?" opens it from anywhere outside a field. */
  open?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<
    "badge" | "button" | "close" | "dialog" | "form" | "hotkeys" | "keys" | "loading" | "severity"
  >;
}
