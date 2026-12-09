/** An image shown by the carousel, the gallery and its viewer (11). */
export interface MediaItem {
  /** A stable key (selection, list keys); default the source. */
  key?: string | number;
  src: string;
  /** What the image shows, for people who cannot see it. */
  alt: string;
  /** Its name ("Manifold 4-1 · Rev B"): captions, the viewer's title, tile names. */
  title?: string;
  /** A line of detail ("Inconel 718 · Rev B"). */
  caption?: string;
  /** A small version for thumbnails and strips; default the source. */
  thumb?: string;
  /**
   * The image's size in px: the loading placeholder takes its ratio, and
   * mixed-ratio galleries lay rows out with it before the image loads.
   */
  width?: number;
  height?: number;
  /** What Download saves; default the source. */
  downloadUrl?: string;
}

export type MediaKey = string | number;

/** Tiles crop to one ratio from the centre; mixed keeps each image's ratio in rows of one height. */
export type GalleryRatio = "1:1" | "4:3" | "mixed";

export interface GalleryProps {
  items: readonly MediaItem[];
  /** The list's name ("Part photos"). */
  label: string;
  /** Tile shape (default 1:1); phones always use 1:1. */
  ratio?: GalleryRatio;
  /** The title and caption under each tile (hidden on phones). */
  captions?: boolean;
  /** Tiles can be selected: a checkbox on each, long-press on phones. */
  selectable?: boolean;
  /** The selected items' keys (v-model:selection). */
  selection?: readonly MediaKey[];
  /** Selection mode: a click toggles the tile (v-model:selecting). */
  selecting?: boolean;
  /** Open the built-in viewer on a click (default true); otherwise only emit open. */
  viewer?: boolean;
  /** The viewer offers Download (default true). */
  downloadable?: boolean;
}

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
}
