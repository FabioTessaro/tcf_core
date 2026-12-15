// Sign out (12.01): end the session, then load the sign-in page, so no state
// of the signed-in user stays in memory.
import { ref } from "vue";

import { logout } from "../api/auth.api";

export function useSignOut(go: (url: string) => void = (url) => window.location.assign(url)) {
  const pending = ref(false);

  /** Sign out, then go to URL (the portal's sign-in page). */
  async function signOut(url: string): Promise<void> {
    pending.value = true;
    try {
      await logout();
    } finally {
      // Gone already (session expired) or not: the sign-in page either way.
      go(url);
    }
  }

  return { pending, signOut };
}
