// The English strings the specs look for (TST-STR-005: texts through their
// keys). The seed signs every account in English.
import auth from "../../../src/platform/auth/locales/en.json" with { type: "json" };
import launcher from "../../../src/platform/launcher/locales/en.json" with { type: "json" };
import common from "../../../src/shared/i18n/locales/en.json" with { type: "json" };

export const strings = { ...common, tcf_core: { ...auth.tcf_core, ...launcher.tcf_core } };

/** STRING with its {placeholders} filled from PARAMS. */
export function fill(string: string, params: Record<string, string | number>): string {
  return Object.entries(params).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    string,
  );
}
