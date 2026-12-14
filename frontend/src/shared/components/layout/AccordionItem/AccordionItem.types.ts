import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";

import type { AccordionValue } from "../Accordion/Accordion.types";

export interface AccordionItemProps {
  value: AccordionValue;
  /** 1–3 words, a noun. */
  title: string;
  icon?: IconName;
  /** A count or short meta after the title ("12"). */
  meta?: string | number;
  /** Errors inside: the header shows the count and the item opens. */
  errors?: number;
  /** Radio: the second line under the title ("3–5 working days"). */
  description?: string;
  /** Radio: on the right (a price). */
  aside?: string;
  disabled?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "accordion…": "…" }. */
  texts?: TextOverrides<"accordion">;
}
