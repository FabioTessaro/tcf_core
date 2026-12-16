// The form logic both auth views share: checks in the browser first, then the
// call; the server's answer becomes translated field errors or one message
// above the fields, never a toast (FE-CLI-002, 003).
import { ref } from "vue";
import { useI18n } from "vue-i18n";

import { AppError, NetworkError, errorKey } from "@shared/frappe";
import { defaultLanguage } from "@shared/i18n";

/** Translated errors by field name. */
export type FieldErrors = Record<string, string>;

export interface AuthFormOptions {
  /** Stay busy after a success: the page is about to be left. */
  stayBusy?: boolean;
}

export function useAuthForm<T>(
  send: (data: T) => Promise<void>,
  check: (data: T) => FieldErrors,
  options: AuthFormOptions = {},
) {
  const { t, te } = useI18n();
  const pending = ref(false);
  const message = ref<string>();
  const errors = ref<FieldErrors>({});

  const translate = (code: string, params: Record<string, unknown>) =>
    t(
      errorKey(code, (key) => te(key) || te(key, defaultLanguage)),
      params,
    );

  /** Check and send DATA; true when the server accepted it. */
  async function submit(data: T): Promise<boolean> {
    message.value = undefined;
    errors.value = check(data);
    if (Object.keys(errors.value).length) return false;
    pending.value = true;
    try {
      await send(data);
      pending.value = Boolean(options.stayBusy);
      return true;
    } catch (error) {
      pending.value = false;
      if (error instanceof NetworkError) message.value = t("common.shell.network");
      else if (error instanceof AppError) {
        errors.value = Object.fromEntries(
          error.fields.map((field) => [field.field, translate(field.code, field.params)]),
        );
        if (!error.fields.length) message.value = translate(error.code, error.params);
      } else throw error;
      return false;
    }
  }

  return { pending, message, errors, submit };
}

/** A plausible email address: the server has the last word. */
export const looksLikeEmail = (value: string) => /^[^@\s]+@[^@\s]+$/.test(value.trim());
