import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";
import type { FieldControlProps } from "@shared/composables";

import type { OptionValue, SelectOption } from "../OptionList";

/**
 * The filter (05.19): auto shows one in the menu from 10 options; panel
 * always; field types in the field itself (search and async selects); none.
 */
export type SelectFilter = "auto" | "panel" | "field" | "none";

export interface SelectProps extends FieldControlProps {
  /** The chosen value, or values (multiple); null for none. */
  modelValue?: OptionValue | readonly OptionValue[] | null;
  options: readonly SelectOption[];
  multiple?: boolean;
  /**
   * Multiple: how the chosen values show in the field. Chips (default), each
   * removable; or text, one label or "2 selected" (dense places, like a
   * table's filter row).
   */
  multipleDisplay?: "chips" | "text";
  /** Shown while nothing is chosen ("Choose a material"). */
  placeholder?: string;
  filter?: SelectFilter;
  /** Options come from the server: no local filtering; search is emitted after 300 ms. */
  remote?: boolean;
  /** Options are loading: a spinner in the field, "Loading options…" in the menu. */
  loading?: boolean;
  /** Offer "Create '…'" when nothing matches (emits create). */
  creatable?: boolean;
  /** A clear button while there is a value (not on required fields). */
  clearable?: boolean;
  /** A leading icon. */
  icon?: IconName;
  /** Rich rows: options with a second line (44, 56 on phones). */
  rich?: boolean;
  /** Width by expected length, in characters. */
  chars?: number;
  name?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "chip" | "close" | "form" | "loading">;
}
