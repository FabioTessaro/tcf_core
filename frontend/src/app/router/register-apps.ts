import type {
  RouteComponent,
  RouteLocation,
  RouteLocationNormalizedLoaded,
  RouteLocationRaw,
  RouteRecordRaw,
} from "vue-router";

import type { AppManifest } from "@sdk";

/** The guards' verdict on a location: true, or where to go instead. */
export type Guard = (to: RouteLocation) => true | RouteLocationRaw;

/**
 * One lazy route subtree per app under its base path, in the app shell layout,
 * with the app's role metadata (FE-COMP-003, FE-COMP-007). The router follows
 * a redirect before any guard runs, so an app's redirects (its home page, say)
 * ask GUARD first: a user the app does not admit stays at the address they
 * asked for, which shows not found, and never learns where the app would have
 * sent them (FE-SHELL-006).
 */
export function appRoutes(
  manifests: readonly AppManifest[],
  layout: RouteComponent,
  guard: Guard = () => true,
): RouteRecordRaw[] {
  return manifests.map((manifest) => ({
    path: manifest.basePath,
    component: layout,
    meta: { roles: manifest.roles, partyTypes: manifest.partyTypes },
    children: guarded(manifest.routes, guard),
  }));
}

/** ROUTES with each redirect asking GUARD first. */
function guarded(routes: readonly RouteRecordRaw[], guard: Guard): RouteRecordRaw[] {
  return routes.map((route) => {
    const children = route.children && guarded(route.children, guard);
    const redirect = route.redirect;
    if (redirect === undefined)
      return (children ? { ...route, children } : route) as RouteRecordRaw;
    return {
      ...route,
      ...(children && { children }),
      redirect: (to: RouteLocation, from: RouteLocationNormalizedLoaded) => {
        const verdict = guard(to);
        if (verdict !== true) return verdict;
        return typeof redirect === "function" ? redirect(to, from) : redirect;
      },
    } as RouteRecordRaw;
  });
}
