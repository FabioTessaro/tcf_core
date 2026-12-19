// Set a new password from a reset link (FE-SHELL-010, BE-API-022): the key is
// checked as the page opens, so an invalid or expired link says so before any
// typing, with one message for both. On success the server has signed the
// account in, and the portal loads again at the launcher: a full page load
// after a form submit is what makes browsers offer to save the new password.
import { onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";

import { AppError, NetworkError } from "@shared/frappe";

import { checkResetKey, setPassword } from "../api/auth.api";

import { useAuthForm, type FieldErrors } from "./useAuthForm";

/** The code of an unknown, expired or used key, and of a disabled account. */
export const RESET_LINK_INVALID = "core.auth.reset_link_invalid";

export type SetPasswordStep = "checking" | "form" | "invalid" | "offline";

export interface NewPassword {
  password: string;
  confirm: string;
}

export function useSetPassword(
  key: string | undefined,
  url: string,
  go: (url: string) => void = (to) => window.location.assign(to),
) {
  const { t } = useI18n();
  const step = ref<SetPasswordStep>("checking");
  const email = ref("");

  /** Check the link's key; offline leaves a way to try again. */
  async function check(): Promise<void> {
    if (!key) {
      step.value = "invalid";
      return;
    }
    step.value = "checking";
    try {
      email.value = (await checkResetKey({ key })).email;
      step.value = "form";
    } catch (error) {
      if (error instanceof NetworkError) step.value = "offline";
      else if (error instanceof AppError) step.value = "invalid";
      else throw error;
    }
  }

  async function send(data: NewPassword): Promise<void> {
    try {
      await setPassword({ key: key ?? "", password: data.password });
    } catch (error) {
      if (error instanceof AppError && error.code === RESET_LINK_INVALID) step.value = "invalid";
      throw error;
    }
  }

  const form = useAuthForm(
    send,
    (data: NewPassword): FieldErrors => {
      if (!data.password) return { password: t("tcf_core.auth.set_password.password_required") };
      if (data.confirm !== data.password) return { confirm: t("common.form.password.mismatch") };
      return {};
    },
    { stayBusy: true },
  );

  /** Save DATA's password, then go to the launcher, signed in. */
  async function save(data: NewPassword): Promise<void> {
    if (await form.submit(data)) go(url);
  }

  onMounted(check);

  return { ...form, step, email, check, save };
}
