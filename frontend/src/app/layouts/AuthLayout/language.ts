// The language of the sign-in pages (FE-I18N, 12.01): guests choose it from
// the language menu. The portal offers the site's enabled languages it has
// strings for (the registry of shared/i18n). A choice switches the strings
// at once and is kept in Frappe's `preferred_language` cookie, which Frappe
// reads for guests: the next visit and the emails sent from these pages
// (the reset link) use it. Signed-in users change their account's language
// instead (the user menu).
import { computed } from "vue";
import { useI18n } from "vue-i18n";

import type { LanguageOption } from "@shared/components/navigation";
import { boot, type Language } from "@shared/frappe";
import { applyLanguage, languages as registry } from "@shared/i18n";

export const COOKIE = "preferred_language";
const YEAR = 60 * 60 * 24 * 365;

/** The languages to offer: enabled on the site (SITE) and known to the portal. */
export function offered(site: readonly Language[] | undefined): LanguageOption[] {
  const known = new Set(registry.map((language) => language.code));
  const enabled = (site ?? []).filter((language) => known.has(language.code));
  if (enabled.length) return enabled.map(({ code, name }) => ({ code, name }));
  // No boot data (the Vite dev server): every registered language, named in itself.
  return registry.map(({ code }) => ({
    code,
    name: new Intl.DisplayNames([code], { type: "language" }).of(code) ?? code,
  }));
}

/** Keep CODE for the guest's next requests and visits. */
export function remember(code: string, doc: Document = document): void {
  const secure = doc.location.protocol === "https:" ? "; Secure" : "";
  doc.cookie = `${COOKIE}=${encodeURIComponent(code)}; path=/; max-age=${YEAR}; SameSite=Lax${secure}`;
}

export function useGuestLanguage() {
  const { locale } = useI18n({ useScope: "global" });
  const options = offered(boot.available_languages);
  const current = computed({
    get: () => locale.value,
    set: (code: string) => {
      locale.value = code;
      applyLanguage(code);
      remember(code);
    },
  });
  return { options, current };
}
