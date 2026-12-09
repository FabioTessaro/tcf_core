import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";
import type { DropPosition } from "@shared/composables";

export type { DropPosition };

export type TreeKey = string | number;

/** A node: folders, assemblies, categories, people. */
export interface TreeNode {
  /** Unique in the whole tree. */
  key: TreeKey;
  label: string;
  /** 18, muted (accent when selected). Parents default to a folder, open or closed. */
  icon?: IconName;
  /** The icon while open (parents). */
  openIcon?: IconName;
  children?: readonly TreeNode[];
  /**
   * Lazy loading: false marks a parent whose children are not loaded yet
   * (the tree's load fetches them on opening); true (or no children) is a leaf.
   */
  leaf?: boolean;
  /** Shown, not selectable or checkable; the cascade skips it. */
  disabled?: boolean;
  /** Takes dropped nodes inside it (default: parents). */
  droppable?: boolean;
}

/** None, single (default), or checkboxes with partial parents. */
export type TreeSelectionMode = "none" | "single" | "checkbox";

export interface TreeProps<N extends TreeNode = TreeNode> {
  nodes: readonly N[];
  selectionMode?: TreeSelectionMode;
  /** The selected key (single), or the checked keys, parents included (checkbox). v-model:selection. */
  selection?: TreeKey | readonly TreeKey[] | null;
  /** Open nodes (v-model:expanded); without it the tree keeps its own. */
  expanded?: readonly TreeKey[];
  /** Lazy loading: the children of a node with leaf false. A rejection shows "Failed · Retry" in place. */
  load?: (node: N) => Promise<readonly N[]>;
  /** A filter field on top; matches keep their parents open. */
  filter?: boolean;
  /** The filter text from outside (the tree select's search): no field of its own. */
  query?: string;
  /** Guide lines along each level (desktop; off on phones). */
  guides?: boolean;
  /**
   * Drag and drop (desktop): true for every node, or a test. Dropping onto
   * a parent moves into it; between rows keeps the level. Emits move.
   */
  draggable?: boolean | ((node: N) => boolean);
  /** The tree's name. */
  ariaLabel?: string;
  /** Scroll inside past this height (a CSS length). */
  maxHeight?: string;
  /**
   * The keyboard is driven from outside (the tree select's field, which
   * keeps focus and points at the active row): the tree takes no focus.
   */
  controlled?: boolean;
  /**
   * Phones: tapping a parent opens it (default); false keeps taps for
   * choosing and opening to the chevron (the tree select, where parents
   * can be chosen).
   */
  openOnTap?: boolean;
  /** Prefix of the rows' ids (default a unique one). */
  id?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "loading…": "…" }. */
  texts?: TextOverrides<"loading" | "tree" | "virtualScroller">;
}
