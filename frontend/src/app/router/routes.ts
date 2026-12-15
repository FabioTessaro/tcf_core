import type { RouteRecordRaw } from "vue-router";

import { authRoutes } from "@/platform/auth";
import { launcherRoutes, notFoundRoutes } from "@/platform/launcher";

import AuthLayout from "../layouts/AuthLayout";
import LauncherLayout from "../layouts/LauncherLayout";

/**
 * Core routes: the protected launcher and the public auth routes (guide
 * 102). Both layouts sit at "/" and the router takes the first of equal
 * matches: the launcher comes first, so "/" is the launcher, not an empty
 * auth layout.
 */
export const coreRoutes: RouteRecordRaw[] = [
  { path: "/", component: LauncherLayout, children: launcherRoutes },
  { path: "/", component: AuthLayout, children: authRoutes },
];

/** Last route: everything unknown. */
export const catchAllRoute: RouteRecordRaw = {
  path: "/:pathMatch(.*)*",
  component: LauncherLayout,
  children: notFoundRoutes,
};
