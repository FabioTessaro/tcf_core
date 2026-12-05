import type { ComputedRef, InjectionKey } from "vue";

import type { IconName } from "@/icon-names";

/** Item keys: the values of the open items, or of the chosen one (radio). */
export type AccordionValue = string | number;

/**
 * The indicator (06.01.2), one kind per area: chevron on the right
 * (default, turns 180°), plus / minus (FAQs, "more options"), a leading
 * chevron (nested lists, turns 90°), or a custom closed / open pair.
 */
export type AccordionIndicator =
  "chevron" | "plus" | "leading" | { closed: IconName; open: IconName };

export interface AccordionProps {
  /** Open items (v-model); radio: the chosen item. */
  modelValue?: AccordionValue | readonly AccordionValue[] | null;
  /** Several open at once (default); false for short sets where comparison doesn't matter. */
  multiple?: boolean;
  /** Boxed in forms and side panels (default); subtle on reading pages. */
  variant?: "boxed" | "subtle";
  indicator?: AccordionIndicator;
  /** Radio accordion: exactly one chosen and open; headers are radios. */
  radio?: boolean;
  /** Radio: names the choice (the radiogroup). */
  label?: string;
  /** The heading level around each header (default 3). */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}

export interface AccordionContext {
  isOpen: (value: AccordionValue) => boolean;
  toggle: (value: AccordionValue) => void;
  open: (value: AccordionValue) => void;
  props: AccordionProps;
  radio: ComputedRef<boolean>;
  /** Move focus between headers (↑ ↓ Home End). */
  onHeaderKeydown: (event: KeyboardEvent) => void;
  /** An item announces its value (openErrors finds it by its string form). */
  register: (value: AccordionValue) => void;
}

export const accordionKey: InjectionKey<AccordionContext> = Symbol("accordion");
