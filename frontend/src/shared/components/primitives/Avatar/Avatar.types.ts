import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";

/** Avatar tiles (03.02): 20, 24, 32, 40, 56. */
export type AvatarSize = "xs" | "s" | "m" | "l" | "xl";

/** Presence, shown as a slanted square and announced as a word. */
export type AvatarPresence = "available" | "busy" | "away" | "offline";

export interface AvatarProps {
  /** The full name: the initials and the accessible name come from it. */
  name: string;
  /** A photo; the initials show until it loads, and if it fails. */
  src?: string;
  /** An icon instead of initials: teams, suppliers. */
  icon?: IconName;
  size?: AvatarSize;
  presence?: AvatarPresence;
  /**
   * A fill instead of ink, such as a division colour (any CSS colour, or
   * light-dark() for one per theme). The initials are white
   * (--color-on-custom, or --avatar-ink): choose a mid to dark tone, 4.5 : 1.
   */
  color?: string;
  /** Next to a visible name: the tile has no accessible name (presence still reads). */
  decorative?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "avatar…": "…" }. */
  texts?: TextOverrides<"avatar">;
}
