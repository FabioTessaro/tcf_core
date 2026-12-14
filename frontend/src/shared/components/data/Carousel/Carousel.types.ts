import type { TextOverrides } from "@shared/i18n";

/** The shape of each slide (11.01.1); auto takes the slide's own height (cards). */
export type CarouselRatio = "16:9" | "4:3" | "1:1" | "auto";

/** Where image slides show their title and caption. */
export type CarouselCaption = "below" | "over" | "none";

export interface CarouselProps<T = unknown> {
  /** The slides: images (MediaItem), or anything the #slide slot draws (cards). */
  items: readonly T[];
  /** The region's name ("Part photos"). */
  label: string;
  /** The first slide in view (v-model). */
  modelValue?: number;
  /** Default 16:9. */
  ratio?: CarouselRatio;
  /** Slides in view at once, 1–4 (default 1); phones show one and the next peeking. */
  perView?: number;
  /** From the last slide, next goes to the first (default off: the arrows stop at the ends). */
  loop?: boolean;
  /** The slanted indicators under the slides (default true; replaced by thumbnails). */
  indicators?: boolean;
  /** A strip of thumbnails instead of the indicators (images only). */
  thumbnails?: boolean;
  /** Image slides' title and caption: below (default), over the image, or none. */
  caption?: CarouselCaption;
  /** "2 / 6" beside the caption. */
  position?: boolean;
  /**
   * Moves on its own every 5 s (or this many ms): only for decorative sets.
   * Pauses on hover, focus and touch, stops after one full round, off on
   * phones and with reduced motion.
   */
  autoplay?: boolean | number;
  /** Image slides are buttons that emit open (to show them in the viewer). */
  openable?: boolean;
  /** A slide's key (default its key or src, else its index). */
  itemKey?: (item: T, index: number) => string | number;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "carousel" | "loading">;
}
