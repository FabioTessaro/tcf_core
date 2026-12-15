// The launcher lists apps by name, A to Z in the user's language (its
// collation: accents and case as a reader there expects).
import type { AppOut } from "../api/launcher.api.types";

export function sortApps(
  apps: readonly AppOut[],
  title: (app: AppOut) => string,
  locale: string,
): AppOut[] {
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  return [...apps].sort((a, b) => collator.compare(title(a), title(b)));
}
