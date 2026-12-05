import type { CardSelect, CardValue } from "../Card/Card.types";

export interface CardGridProps {
  /** Names the collection (a labelled group). */
  label: string;
  /** How cards are picked; none by default. */
  select?: CardSelect;
  /** The selected cards' values (v-model): an array, or one value for radio. */
  modelValue?: readonly CardValue[] | CardValue | null;
}
