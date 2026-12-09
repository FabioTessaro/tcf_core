import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";

/**
 * What a node shows (10.04.1): a person (default: initials on an ink square,
 * the name over the role), a team (a team icon, the name over its detail:
 * "6 people · M. Rossi"), or a label (the name only, for units such as
 * "Production"). Anything else goes through the chart's node slot.
 */
export type OrgNodeKind = "person" | "team" | "label";

export interface OrgNode {
  key: string | number;
  /** The name; with the detail it names the node ("M. Rossi, Head of design"). */
  name: string;
  kind?: OrgNodeKind;
  /** The second line: a person's role, a team's size and lead. */
  detail?: string;
  /** A person's photo (on the square tile; initials until it loads). */
  src?: string;
  /** A team's or label's icon (teams default to group). */
  icon?: IconName;
  /** The node's children: a row under it, or a column with `stack`. */
  children?: OrgNode[];
  /**
   * false: there are children, not loaded yet. Opening the node calls the
   * chart's `load`, and its toggle spins meanwhile (lazy levels).
   */
  leaf?: boolean;
  /**
   * People under the node, for the collapsed toggle ("5") and the label
   * ("5 people hidden"). Default: the loaded descendants.
   */
  count?: number;
  /**
   * Draw this node's children as a column under it instead of a row.
   *
   * A wide level (a director with twelve reports) makes a top-down chart
   * very wide; 10.04.1 lets it "wrap into a column under the parent". With
   * `stack`, the children are listed one under the other below the node,
   * left-aligned, with a 24 indent; the parent's connector drops from its
   * centre, runs left to a spine in the middle of the indent, and the spine
   * meets each child at the middle of its node: elbows only, never diagonal
   * (10.04.1 "Lines"). Keyboard movement does not change: ← → still move
   * between the children (siblings), ↑ to the parent.
   *
   * Per node, so a chart can stack only its widest levels. Stacked children
   * are best leaves or collapsed: a stacked child's own children are drawn
   * under it as usual, and widen the column. Phones ignore it (the chart is
   * an indented list there).
   */
  stack?: boolean;
  disabled?: boolean;
}

export interface OrgChartProps {
  /** The roots: usually one person. */
  nodes: readonly OrgNode[];
  /** The chart's name (the tree's aria-label). */
  ariaLabel: string;
  /** The selected node's key (v-model:selection); undefined: none. */
  selection?: OrgNode["key"];
  /** Nodes can be selected (default true): single selection, accent top edge. */
  selectable?: boolean;
  /** Open nodes (v-model:expanded). Default: every loaded node with children. */
  expanded?: readonly OrgNode["key"][];
  /** Nodes can be collapsed and expanded (default true): the toggles. */
  collapsible?: boolean;
  /** Load a node's children (lazy levels: nodes with leaf false). */
  load?: (node: OrgNode) => Promise<OrgNode[]>;
  /** The canvas height (CSS length; default 480). */
  height?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "avatar…": "…" }. */
  texts?: TextOverrides<"avatar" | "badge" | "button" | "loading" | "orgChart" | "tree">;
}
