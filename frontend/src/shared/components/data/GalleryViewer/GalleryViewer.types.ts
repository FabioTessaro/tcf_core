import type { TextOverrides } from "@shared/i18n";
import type { MediaItem } from "../Gallery/Gallery.types";

export interface GalleryViewerProps {
  items: readonly MediaItem[];
  /** Shown (v-model:open). */
  open: boolean;
  /** The image shown (v-model:index). */
  index?: number;
  /** Offer Download (default true). */
  downloadable?: boolean;
  /** The element it grows from as it opens (the tile). */
  origin?: HTMLElement | null;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "gallery" | "loading" | "viewer">;
}
