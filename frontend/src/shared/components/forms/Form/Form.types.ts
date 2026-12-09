import type { TextOverrides } from "@shared/i18n";

export interface FormProps {
  /**
   * Translated errors by field name: the server's field errors, mapped by
   * the feature (FE-CLI-003). Each shows under its field (FormField name)
   * and in the summary on top.
   */
  errors?: Readonly<Record<string, string>>;
  /** An error that belongs to no field ("The order was changed by someone else."). */
  message?: string;
  /** The summary of field errors on top (default). */
  summary?: boolean;
  /** Fields fill the form's width (Fluid). */
  fluid?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "form" | "loading" | "severity">;
}
