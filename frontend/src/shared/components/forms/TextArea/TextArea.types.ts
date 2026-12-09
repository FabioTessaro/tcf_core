import type { TextOverrides } from "@shared/i18n";
import type { FieldControlProps } from "@shared/composables";

export interface TextAreaProps extends FieldControlProps {
  modelValue?: string;
  placeholder?: string;
  /** Rows at rest (default 3). */
  rows?: number;
  /** Rows it grows to before scrolling (default 10; 6 on phones). */
  maxRows?: number;
  /** Grow with the content (default); off: a fixed height with a resize handle. */
  autoGrow?: boolean;
  maxlength?: number;
  /** The counter under the area: from 80 % of the limit (auto, default), always, or never. */
  counter?: "auto" | "always" | "never";
  /** The main input of its form: Ctrl / ⌘ + Enter submits (emits submit). */
  submitOnModEnter?: boolean;
  name?: string;
  autocomplete?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "form…": "…" }. */
  texts?: TextOverrides<"form" | "loading">;
}
