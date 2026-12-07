import type { IconName } from "@/icon-names";
import type { FieldControlProps } from "@shared/composables";

import type { TreeKey, TreeNode } from "../../data/Tree";

export interface TreeSelectProps<N extends TreeNode = TreeNode> extends FieldControlProps {
  /** The chosen node (single), or the checked nodes, parents included (multiple). */
  modelValue?: TreeKey | readonly TreeKey[] | null;
  nodes: readonly N[];
  /** Several, with checkboxes: checking a parent checks its children. */
  multiple?: boolean;
  placeholder?: string;
  /** A search field on top of the tree (default true): matches show with their ancestors. */
  filter?: boolean;
  /** Lazy loading: the children of a node with leaf false. */
  load?: (node: N) => Promise<readonly N[]>;
  clearable?: boolean;
  icon?: IconName;
  name?: string;
}
