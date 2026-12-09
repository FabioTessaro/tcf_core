import type { TextOverrides } from "@shared/i18n";

/** What is blocked (03.04): a region, or the page below its header. */
export type BlockUIScope = "region" | "page";

export interface BlockUIProps {
  /** The region is being saved or is locked: it cannot be used meanwhile. */
  blocked: boolean;
  /** What is happening, or who holds the lock ("Saving test results…", "Anna Weber is editing"). */
  message: string;
  /** Waiting on a person, not the system: no spinner. */
  locked?: boolean;
  scope?: BlockUIScope;
  /** Announced politely when the block ends ("Saved"). */
  doneMessage?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "loading…": "…" }. */
  texts?: TextOverrides<"loading">;
}
