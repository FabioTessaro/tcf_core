// Forgot password: ask for a reset link, then a neutral "check your email"
// that never says whether the account exists (BE-API-022). Sending again
// waits for a cooldown. The link opens the set-password page (FE-SHELL-010).
import { onScopeDispose, ref } from "vue";
import { useI18n } from "vue-i18n";

import { requestPasswordReset } from "../api/auth.api";
import type { PasswordResetIn } from "../api/auth.api.types";

import { looksLikeEmail, useAuthForm, type FieldErrors } from "./useAuthForm";

/** Seconds before the link can be sent again. */
export const RESEND_SECONDS = 45;

export type ForgotPasswordStep = "request" | "sent";

export function useForgotPassword() {
  const { t } = useI18n();
  const step = ref<ForgotPasswordStep>("request");
  const sentTo = ref("");
  const wait = ref(0);
  const resent = ref(false);
  let timer: ReturnType<typeof setInterval> | undefined;

  const form = useAuthForm(requestPasswordReset, (data: PasswordResetIn): FieldErrors => {
    if (!data.email.trim()) return { email: t("tcf_core.auth.fields.email_required") };
    return looksLikeEmail(data.email) ? {} : { email: t("tcf_core.auth.fields.email_invalid") };
  });

  function stopTimer(): void {
    if (timer !== undefined) clearInterval(timer);
    timer = undefined;
  }

  function startCooldown(): void {
    stopTimer();
    wait.value = RESEND_SECONDS;
    timer = setInterval(() => {
      wait.value -= 1;
      if (wait.value <= 0) stopTimer();
    }, 1000);
  }

  /** Ask for a link for DATA's email. */
  async function send(data: PasswordResetIn): Promise<void> {
    if (!(await form.submit(data))) return;
    sentTo.value = data.email.trim();
    step.value = "sent";
    startCooldown();
  }

  /** Send the link again, once the cooldown is over. */
  async function resend(): Promise<void> {
    if (wait.value > 0 || form.pending.value) return;
    resent.value = false;
    if (!(await form.submit({ email: sentTo.value }))) return;
    resent.value = true;
    startCooldown();
  }

  onScopeDispose(stopTimer);

  return { ...form, step, sentTo, wait, resent, send, resend };
}

/** SECONDS as m:ss ("0:45"). */
export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
