// What the chart shares with its recursive branches (internal to OrgChart).
import type { InjectionKey, Ref } from "vue";

import type { ChildrenOf, Key } from "./org-model";
import type { OrgNode } from "./OrgChart.types";

export interface OrgChartContext {
  children: ChildrenOf;
  isOpen: (key: Key) => boolean;
  isLoading: (key: Key) => boolean;
  /** Has a toggle: collapsible and has (or may load) children. */
  hasToggle: (node: OrgNode) => boolean;
  selectable: () => boolean;
  selection: Readonly<Ref<Key | undefined>>;
  /** The node holding the tab stop. */
  focusKey: Readonly<Ref<Key | undefined>>;
  /** The accessible name: "M. Rossi, Head of design, 5 people hidden". */
  label: (node: OrgNode) => string;
  /** What the closed toggle shows: the hidden count, or 0 when unknown. */
  hidden: (node: OrgNode) => number;
  toggle: (node: OrgNode) => void;
  select: (node: OrgNode) => void;
}

export const orgChartKey: InjectionKey<OrgChartContext> = Symbol("org-chart");
