// The user's own account (guide 102): the only code of this feature talking
// to the backend (FE-STR-008).
import { call } from "@shared/frappe";

import type { LanguageIn } from "./account.api.types";

const api = "tcf_core.account.api";

/** Make CODE the language of the current user's account. */
export async function setLanguage(data: LanguageIn): Promise<void> {
  await call(`${api}.set_language`, { ...data }, { write: true });
}
