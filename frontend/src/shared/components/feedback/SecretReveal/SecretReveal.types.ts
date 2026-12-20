import type { TextOverrides } from "@shared/i18n";

export interface SecretRevealProps {
  /** The secret, shown this once: the server keeps only its hash. */
  value: string;
  /** What the secret is ("API secret"); names the value for screen readers. */
  label: string;
  /** The value that goes with it and is not secret ("API key"), shown above. */
  identifier?: { label: string; value: string };
  /** Replaces built-in texts (FE-I18N-005): keys under `common.secretReveal`. */
  texts?: TextOverrides<"secretReveal">;
}
