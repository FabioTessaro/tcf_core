import type { TextOverrides } from "@shared/i18n";

export interface FieldSetProps {
  /** Names the group; announced before each field. */
  legend: string;
  description?: string;
  /** Standard boxed (default); subtle on reading pages; filled to set a group apart on a white panel. */
  variant?: "boxed" | "subtle" | "filled";
  /** The legend row opens and closes the fields. */
  collapsible?: boolean;
  /** Collapsed (v-model:collapsed); shows the field count; opens on errors. */
  collapsed?: boolean;
  /** Enabled by a switch in the legend (v-model:enabled); off disables the fields and keeps their values. */
  switchable?: boolean;
  enabled?: boolean;
  /** A message for the group as a whole ("Select at least one approver."). */
  error?: string;
  disabled?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "fieldSet…": "…" }. */
  texts?: TextOverrides<"fieldSet" | "form" | "loading">;
}
