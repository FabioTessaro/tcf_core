import type { ComputedRef, InjectionKey } from "vue";
import type { RouteLocationRaw } from "vue-router";

export type CardValue = string | number;

/** Outlined (default), filled (--bg), highlighted (accent frame, a featured item). */
export type CardVariant = "outlined" | "filled" | "highlighted";

/** How a card is picked: checkbox (several), radio (one), tab (very dense grids; not on media cards, which take a checkbox instead). */
export type CardSelect = "checkbox" | "radio" | "tab";

export interface CardStat {
  label: string;
  value: string | number;
  /** "12 this week". */
  change?: string;
  trend?: "up" | "down";
}

export interface CardProps {
  /** The card's heading. */
  title?: string;
  /** Above the title, mono: an identifier ("TCF-INL-0420 · Rev C"). */
  eyebrow?: string;
  variant?: CardVariant;
  /** The whole card opens this (one link on the title, stretched over the card). */
  to?: RouteLocationRaw;
  href?: string;
  /** The title's heading level (default 3). */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Identity in a CardGrid. */
  value?: CardValue;
  /** Selectable on its own (outside a grid). */
  select?: CardSelect;
  /** Selected (v-model:selected). */
  selected?: boolean;
  /** Radio cards: the group's name. */
  name?: string;
  /** A media card: the checkbox shows on hover (and always in selection mode). */
  media?: boolean;
  /** The stat card: a value with its label and change; the right edge cut at 10°. */
  stat?: CardStat;
  disabled?: boolean;
}

export interface CardGridContext {
  select: ComputedRef<CardSelect | undefined>;
  /** Selection mode: any card selected (every card shows its control). */
  mode: ComputedRef<boolean>;
  isSelected: (value: CardValue) => boolean;
  toggle: (value: CardValue) => void;
  name: string;
  /** Phones: a long-press starts selection mode with this card. */
  start: (value: CardValue) => void;
}

export const cardGridKey: InjectionKey<CardGridContext> = Symbol("card-grid");
