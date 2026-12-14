import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";

/** Five severities (09.01): help is neutral, for remarks. */
export type MessageSeverity = "info" | "success" | "warning" | "danger" | "help";

/** Normal (tint and a 3 px edge), outlined, subtle (no box, under a field), contrast (ink). */
export type MessageVariant = "normal" | "outlined" | "subtle" | "contrast";

/** Small 12, medium 13 (default; phones), large 14 with a title. */
export type MessageSize = "s" | "m" | "l";

/** A link after the text: href to navigate, or run. */
export interface MessageAction {
  label: string;
  href?: string;
  run?: () => void;
}

/** A field in a form summary: the link moves focus to the element with this id. */
export interface MessageField {
  label: string;
  id: string;
}

export interface MessageProps {
  severity?: MessageSeverity;
  variant?: MessageVariant;
  size?: MessageSize;
  /** Optional, 13 / 600. */
  title?: string;
  /** The message; or the default slot. */
  text?: string;
  /** Default: the severity's; false for none. */
  icon?: IconName | false;
  /** A × (informational messages only: errors and warnings stay until fixed). */
  closable?: boolean;
  /** Closes itself after this many ms, paused on hover and focus (not for errors or warnings). */
  life?: number;
  action?: MessageAction;
  /** Form summary: the fields to fix, as links to them. */
  fields?: readonly MessageField[];
  /** Move focus to the message when it appears (the form summary on submit). */
  focus?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "loading" | "message" | "severity">;
}
