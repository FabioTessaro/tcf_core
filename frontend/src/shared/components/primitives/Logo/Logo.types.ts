/** Brand marks in assets/brand/: the lockup (symbol and wordmark), the wordmark alone, the symbol alone. */
export type LogoVariant = "lockup" | "wordmark" | "symbol";

/** The background the logo sits on; auto follows the theme. */
export type LogoBackground = "auto" | "light" | "dark";

export interface LogoProps {
  variant?: LogoVariant;
  on?: LogoBackground;
  /** Decorative when the brand name is already written next to it: no accessible name. */
  decorative?: boolean;
}
