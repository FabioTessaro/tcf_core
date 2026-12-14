import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";
import type { FieldSize, FieldVariant, FloatPlacement, LabelPosition } from "@shared/composables";

export interface FieldBoxProps {
  /** The control's id: the float or ifta label's for. */
  id: string;
  size?: FieldSize;
  variant?: FieldVariant;
  invalid?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  /** Has a value: a float label stays up, the clear button shows. */
  filled?: boolean;
  /** Float and ifta labels: the text, its id and where it sits. */
  label?: string;
  labelId?: string;
  labelPosition?: LabelPosition;
  floatPlacement?: FloatPlacement;
  required?: boolean;
  /** A leading icon, decorative (05.05). */
  icon?: IconName;
  /** Fixed text before or after the value, muted: "https://", "N·m", "€". */
  prefix?: string;
  suffix?: string;
  /** A spinner at the end: checking, loading options. */
  loading?: boolean;
  /** A filled status icon at the end, paired with helper or error text. */
  status?: "success" | "danger";
  /** Show a clear button while filled (not on read-only or disabled fields). */
  clearable?: boolean;
  /** The clear button's name ("Clear part name"). */
  clearLabel?: string;
  /** Fill the column. */
  fluid?: boolean;
  /** Text areas and tag fields: content grows, label and icons top-aligned. */
  multiline?: boolean;
  /** Mono face for codes, masks and dates. */
  mono?: boolean;
  /** Text alignment of the value: end for numbers in tables, center between steppers. */
  align?: "start" | "end" | "center";
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "loading…": "…" }. */
  texts?: TextOverrides<"loading">;
}
