import type { Component } from "vue";

import type { IconName } from "@/icon-names";

/** The five default tones (03.16); a rule may give its own colour instead. */
export type StatusTone = "neutral" | "info" | "success" | "warning" | "danger";

/** Built-in templates: a 10° bar, a slanted dot, an icon, a tinted tag; or any component. */
export type StatusTemplate = "bar" | "dot" | "icon" | "tag";

/** What a custom template receives. */
export interface StatusTemplateProps {
  label: string;
  /** The CSS colour of the status. */
  color: string;
  tone: StatusTone | undefined;
}

type Value = string | number | boolean | null;

export interface StatusRule<R = Record<string, unknown>> {
  /**
   * When the rule applies: a value, a list of values, a test of the value and
   * the record, or "otherwise" (the fallback, last).
   */
  when:
    Value | readonly Value[] | ((value: unknown, record: R | undefined) => boolean) | "otherwise";
  label: string;
  tone?: StatusTone;
  /**
   * A colour instead of the tone: any CSS colour, light-dark() for one per
   * theme. Needs 3 : 1 on the page, 4.5 : 1 as tag text.
   */
  color?: string;
  template?: StatusTemplate | Component;
  /** For the icon template. */
  icon?: IconName;
}

export interface StatusIndicatorProps<R = Record<string, unknown>> {
  /** The field's value. */
  value: unknown;
  /** Rules, top to bottom; the first match wins. Defined once per field and reused. */
  rules: readonly StatusRule<R>[];
  /** The whole record, for rules that test more than the value. */
  record?: R;
  /** Template for rules that set none (default bar). */
  template?: StatusTemplate | Component;
  /** Announce changes politely: where the user changed the status. */
  announce?: boolean;
}
