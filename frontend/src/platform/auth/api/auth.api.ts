// The auth endpoints of core (BE-API-022, guide 102 `auth/`): the only code of
// this feature talking to the backend (FE-STR-008). Writes, never retried.
import { call } from "@shared/frappe";

import type {
  LoginIn,
  PasswordResetIn,
  ResetKeyIn,
  ResetKeyOut,
  SetPasswordIn,
} from "./auth.api.types";

const api = "tcf_core.auth.api";

/** Sign in; the session cookie comes with the answer. */
export async function login(data: LoginIn): Promise<void> {
  await call(`${api}.login`, { ...data }, { write: true });
}

/** Sign out of the current session. */
export async function logout(): Promise<void> {
  await call(`${api}.logout`, undefined, { write: true });
}

/** Ask for a reset link: the answer is the same whether the account exists or not. */
export async function requestPasswordReset(data: PasswordResetIn): Promise<void> {
  await call(`${api}.request_password_reset`, { ...data }, { write: true });
}

/** The account a reset key belongs to; `core.auth.reset_link_invalid` otherwise. */
export async function checkResetKey(data: ResetKeyIn): Promise<ResetKeyOut> {
  return call<ResetKeyOut>(`${api}.check_reset_key`, { ...data }, { write: true });
}

/** Choose a new password with a reset key; the session cookie comes with the answer. */
export async function setPassword(data: SetPasswordIn): Promise<void> {
  await call(`${api}.set_password`, { ...data }, { write: true });
}
