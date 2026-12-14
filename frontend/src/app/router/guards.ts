import type { RouteLocationNormalized, RouteLocationRaw, Router } from "vue-router";

import { isLoggedIn } from "@shared/frappe";

/**
 * The login wall (FE-SHELL-002, UX only: the page controller and the API
 * enforce access). Guests go to login and come back to where they were going;
 * logged-in users don't see the login page. Role and party-type checks come
 * with the first app routes (docs/conformance.md).
 */
export function loginWall(to: RouteLocationNormalized, loggedIn: boolean): true | RouteLocationRaw {
  if (to.meta.public) return loggedIn && to.name === "login" ? { name: "launcher" } : true;
  return loggedIn ? true : { name: "login", query: { redirect: to.fullPath } };
}

/**
 * The remembered destination (`?redirect=`) if it is an internal portal path,
 * else null (FE-SHELL-003, SYS-ACC-003). Values are router paths, as the guard
 * and the portal page controller write them: "/hr/leave?tab=1". Anything that
 * could leave the portal (another origin, "//host", "/\\host", a scheme) is refused.
 */
export function internalRedirect(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/") || /^\/[/\\]/.test(value)) return null;
  if ([...value].some((c) => c.charCodeAt(0) < 32)) return null;
  const base = "https://portal.invalid";
  let url: URL;
  try {
    url = new URL(value, base);
  } catch {
    return null;
  }
  if (url.origin !== base) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

export function installGuards(router: Router, loggedIn: () => boolean = () => isLoggedIn()): void {
  router.beforeEach((to) => loginWall(to, loggedIn()));
}
