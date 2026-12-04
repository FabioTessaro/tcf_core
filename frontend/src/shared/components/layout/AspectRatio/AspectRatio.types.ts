/** Ratios (02.01): square, 4:3, 3:2, 16:9. */
export type AspectRatioValue = "1:1" | "4:3" | "3:2" | "16:9";

/** Cover fills the frame (photos; edges may crop); contain shows it whole (drawings, scans, certificates). */
export type AspectRatioFit = "cover" | "contain";

export interface AspectRatioProps {
  ratio?: AspectRatioValue;
  fit?: AspectRatioFit;
  /** An image; or put any media (video, canvas) in the default slot. */
  src?: string;
  /** The image's alternative text; "" when it is decoration. Required with SRC. */
  alt?: string;
  /** The point kept in view when cover crops ("50% 30%"; default centre). */
  focus?: string;
}
