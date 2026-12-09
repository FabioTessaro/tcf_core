// The portal's own texts in tests (TST-STR-005): assert a text through its
// translation key, so changing the wording in a locale file breaks no test.
// tk resolves KEY in the default language exactly as the components do
// (named values, plural count).
import { createI18n } from "vue-i18n";

import type { CommonTextKey } from "@shared/i18n";
import en from "@shared/i18n/locales/en.json";

const i18n = createI18n({ legacy: false, locale: "en", messages: { en } });

type Named = Record<string, unknown>;

/** The default-language text of a core common string. */
export function tk(key: `common.${CommonTextKey}`, named?: Named, count?: number): string;
export function tk(key: `common.${CommonTextKey}`, count: number): string;
export function tk(key: string, named?: Named | number, count?: number): string {
  const t = i18n.global.t as (key: string, ...args: unknown[]) => string;
  if (typeof named === "number") return t(key, named);
  if (count !== undefined) return t(key, named ?? {}, count);
  return named ? t(key, named) : t(key);
}
