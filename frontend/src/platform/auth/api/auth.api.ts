// The auth endpoints of core (BE-API-022, guide 102 `auth/`): the only code of
// this feature talking to the backend (FE-STR-008). Writes, never retried.
import { call } from "@shared/frappe";

import type { LoginIn, PasswordResetIn } from "./auth.api.types";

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
