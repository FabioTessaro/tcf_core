// Sign in (FE-SHELL-003): on success the portal page is loaded again, so the
// boot data carries the new session, at the remembered destination.
import { useI18n } from "vue-i18n";

import { login } from "../api/auth.api";
import type { LoginIn } from "../api/auth.api.types";

import { useAuthForm, type FieldErrors } from "./useAuthForm";

export function useLogin(go: (url: string) => void = (url) => window.location.assign(url)) {
  const { t } = useI18n();
  const form = useAuthForm(
    login,
    (data: LoginIn): FieldErrors => ({
      ...(data.email.trim() ? {} : { email: t("tcf_core.auth.fields.email_required") }),
      ...(data.password ? {} : { password: t("tcf_core.auth.fields.password_required") }),
    }),
    { stayBusy: true },
  );

  /** Sign in with DATA, then go to URL (the portal page of the destination). */
  async function signIn(data: LoginIn, url: string): Promise<void> {
    if (await form.submit(data)) go(url);
  }

  return { ...form, signIn };
}
