import type { TextOverrides } from "@shared/i18n";
import type { FieldSize, FieldVariant, FloatPlacement, LabelPosition } from "@shared/composables";

export interface FormFieldProps {
  /** The control's name, always set: shown, floated or visually hidden. Sentence case, one line. */
  label: string;
  /** Top (default), side (compact forms; top on phones), hidden, float or ifta. */
  labelPosition?: LabelPosition;
  /** Float labels: on the border (default; inside on phones), inside a 48 px box, or above. Subtle fields always sit inside. */
  floatPlacement?: FloatPlacement;
  /** Under the control: a hint, an example, the limits. Replaced by an error. */
  helper?: string;
  /** The error to show; it replaces the helper (and the form's error for this name). */
  error?: string;
  required?: boolean;
  /** "(optional)" after the label, in forms where most fields are required. */
  optional?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  /** Longer context behind an info icon: a tooltip, a small sheet on phones. */
  info?: string;
  /** The field's name in its Form: the server's errors for it show here (FE-CLI-003). */
  name?: string;
  /** Passed to the control: 28 · 36 · 44. */
  size?: FieldSize;
  /** Passed to the control: boxed or subtle. */
  variant?: FieldVariant;
  /** Checkbox and radio lists: a fieldset whose legend is the label. */
  group?: boolean;
  /** The control's id (default generated). */
  id?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "form" | "loading">;
}
