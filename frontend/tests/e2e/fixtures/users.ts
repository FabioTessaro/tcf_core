// The accounts of the e2e specs: the core seed creates them on the test site
// (tcf_core/account/seed.py, run by `just test-e2e` and level 2) with the
// same password. Synthetic, test sites only (BE-DATA-006).
import path from "node:path";

export const password = process.env.E2E_PASSWORD ?? "Tolerance-Lathe-42-Granite"; // gitleaks:allow (synthetic, test sites only)

export const users = {
  /** Internal user: the stored session of most specs. */
  employee: "e2e.employee@example.com",
  /** Internal user who signs in and out in the specs (sessions not stored). */
  signin: "e2e.signin@example.com",
  /** Internal user whose language a spec changes. */
  language: "e2e.language@example.com",
  /** External user (Website User). */
  external: "e2e.external@example.com",
  /** System Manager: every installed app that admits administrators is in their launcher. */
  admin: "e2e.admin@example.com",
} as const;

export type User = keyof typeof users;

/** The account each spec project resets, with the reset key the seed stored for it. */
export const resetAccounts: Record<"desktop" | "mobile", { email: string; key: string }> = {
  desktop: { email: "e2e.reset.desktop@example.com", key: "e2e0".repeat(14) },
  mobile: { email: "e2e.reset.mobile@example.com", key: "e2e1".repeat(14) },
};

const emails = new Map(Object.entries(users) as [User, string][]);

/** USER's email address. */
export function emailOf(user: User): string {
  return emails.get(user) ?? "";
}

/** The users global-setup signs in once, for the specs to reuse. */
export const stored: User[] = ["employee", "language", "external", "admin"];

/** Where USER's signed-in browser state is kept between global-setup and the specs. */
export function storageFile(user: User): string {
  return path.join(import.meta.dirname, "..", "..", "..", ".cache", "e2e", `${user}.json`);
}

/** Options for test.use(): the specs run as USER, already signed in. */
export function as(user: User) {
  return { storageState: storageFile(user) };
}
