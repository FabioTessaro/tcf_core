import type { IconName } from "@/icon-names";

export type OptionValue = string | number;

/** One option of a select, list box or suggestion list. */
export interface SelectOption<V extends OptionValue = OptionValue> {
  value: V;
  label: string;
  /** A second line (rich rows): "Modena · 4 open POs". */
  description?: string;
  /** Right-aligned mono detail: "SLM", "billet". */
  meta?: string;
  icon?: IconName;
  disabled?: boolean;
  /** The group heading it sits under. */
  group?: string;
}

export interface OptionListProps {
  id: string;
  options: readonly SelectOption[];
  /** Values currently chosen. */
  selected: readonly OptionValue[];
  /** The option the keyboard points at (index into options). */
  active?: number;
  multiple?: boolean;
  /** Multiple: a checkbox on each row (default) or the highlight only. */
  checkboxes?: boolean;
  /** Text to highlight in labels (the filter). */
  highlight?: string;
  /** The list's name. */
  label?: string;
  labelledby?: string;
  /** Rows: 32 (44 rich, 44 / 56 on phones). */
  rich?: boolean;
  /** Not focusable: the control keeps focus (aria-activedescendant). */
  focusable?: boolean;
}
