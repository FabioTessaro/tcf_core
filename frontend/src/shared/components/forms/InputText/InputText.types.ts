import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";
import type { FieldControlProps } from "@shared/composables";
import type { KeyFilter } from "@shared/utils";

/** What the field holds: sets the keyboard and autofill (05.04.2). */
export type InputTextType = "text" | "email" | "tel" | "url" | "search";

export interface InputTextProps extends FieldControlProps {
  modelValue?: string;
  type?: InputTextType;
  /** An example value ("TCF-INL-0000"); with a float label it moves to the helper. */
  placeholder?: string;
  /** Autofill hint; default from the type (off for search and codes). */
  autocomplete?: string;
  /** The on-screen keyboard; default from the type. */
  inputmode?: "text" | "email" | "tel" | "url" | "search" | "numeric" | "decimal" | "none";
  /** A clear button while there is a value (never on required fields). */
  clearable?: boolean;
  /** A leading icon (decorative). */
  icon?: IconName;
  /** Fixed text before or after the value. */
  prefix?: string;
  suffix?: string;
  loading?: boolean;
  /** A status icon at the end, paired with helper or error text. */
  status?: "success" | "danger";
  /** Codes, serials and IDs: mono face, spellcheck off. */
  mono?: boolean;
  /** Width by expected length, in characters ("width says length"). */
  chars?: number;
  /** At most this many characters. */
  maxlength?: number;
  /** Show "12 / 16" in the label row (with maxlength). */
  counter?: boolean;
  /** Drop characters outside a set as they are typed (05.13). */
  keyFilter?: KeyFilter;
  align?: "start" | "end" | "center";
  name?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "form…": "…" }. */
  texts?: TextOverrides<"form" | "loading">;
}
