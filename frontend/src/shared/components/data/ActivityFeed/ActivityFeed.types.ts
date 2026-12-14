import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";

export interface FeedEntry {
  key: string | number;
  /** Who did it; none for a system event (its icon is the marker). */
  actor?: { name: string; avatar?: string };
  /** A system event's marker (default the system icon). */
  icon?: IconName;
  /** What happened, after the actor: "released", "commented", "attached". */
  action: string;
  /** What it happened to, mono: "Rev C", "INL-0420_C.step". */
  object?: string;
  /** As shown, mono: "10:42". */
  time: string;
  /** The day group's heading, as shown: "Today", "12 Sep". */
  day: string;
  /** A comment's text, in a quote under the line. */
  comment?: string;
}

export interface ActivityFeedProps {
  /** Newest first. */
  entries: readonly FeedEntry[];
  /** Names the feed ("Activity"). */
  ariaLabel: string;
  /** Older entries exist: an "Earlier" button at the end (emits earlier). */
  hasEarlier?: boolean;
  /** Loading: older entries or a refresh. */
  loading?: boolean;
  /** Pull to refresh on phones, and a Refresh button in the header (emits refresh). */
  refreshable?: boolean;
  /** A comment box at the end (emits comment); sticks to the bottom on phones. */
  commentable?: boolean;
  /** Who is commenting: the box's avatar. */
  user?: { name: string; avatar?: string };
  /** Scroll inside past this height (a CSS length). */
  maxHeight?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "avatar…": "…" }. */
  texts?: TextOverrides<"avatar" | "badge" | "button" | "feed" | "loading">;
}
