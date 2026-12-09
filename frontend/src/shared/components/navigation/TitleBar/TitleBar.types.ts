import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";

export interface TitleBarAction {
  key?: string;
  label: string;
  icon: IconName;
  disabled?: boolean;
  run?: () => void;
}

export interface TitleBarProps {
  /**
   * section: a root page (menu · title · actions); detail: back · title;
   * task: close · title · the primary as a text button (full screen);
   * selection: the contrast bar, close · "N selected" · actions; search:
   * back · the field in the title's place.
   */
  variant?: "section" | "detail" | "task" | "selection" | "search";
  /**
   * The one leading button: menu (opens the drawer), back or close.
   * Defaults: section none, detail and search back, task and selection close.
   */
  leading?: "menu" | "back" | "close" | "none";
  /** The page title (h1). */
  title?: string;
  /** Detail: follows the title on its one line ("TCF-INL-0420 · Plenum, upper"). */
  subtitle?: string;
  /** Detail and search: names the back target ("Parts"). */
  backLabel?: string;
  /** Icon actions: two show, the rest fold into More. */
  actions?: readonly TitleBarAction[];
  /** Task: the primary action's label ("Save"). */
  doneLabel?: string;
  doneDisabled?: boolean;
  /** Selection: how many are selected. */
  count?: number;
  /** Search: the query (v-model:query) and the field's label. */
  query?: string;
  searchLabel?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<
    "badge" | "button" | "close" | "loading" | "menu" | "menuBar" | "selection" | "titleBar"
  >;
}
