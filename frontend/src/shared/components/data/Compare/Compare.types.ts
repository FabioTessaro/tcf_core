import type { TextOverrides } from "@shared/i18n";

/** One side of a comparison. */
export interface CompareImage {
  src: string;
  /** What it shows, for people who cannot see it. */
  alt: string;
  /** Its tag ("Rev B"); it also names the handle. */
  label: string;
}

/**
 * How the two images meet (11.02): on top of each other split by a handle
 * (default), side by side with zoom and pan in sync, or blended by a slider.
 */
export type CompareMode = "slider" | "side" | "fade";

export interface CompareProps {
  /** The first image: left, or on top. */
  before: CompareImage;
  /** The second image: right, or below. */
  after: CompareImage;
  /** Where the split sits, or how far the blend has gone: 0–100 % (v-model, default 50). */
  modelValue?: number;
  mode?: CompareMode;
  /** The split runs across (vertical: the handle moves up and down). */
  orientation?: "horizontal" | "vertical";
  /** The frame's ratio ("16 / 9"); default the after image's own. */
  ratio?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "compare" | "form" | "loading">;
}
