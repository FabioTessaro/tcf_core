import type { RouteRecordRaw } from "vue-router";

// The only public routes of the portal (FE-SHELL-001, SYS-ACC-001).
export const authRoutes: RouteRecordRaw[] = [
  {
    path: "login",
    name: "login",
    component: () => import("./views/LoginView"),
    meta: { public: true, title: "tcf_core.auth.login.title" },
  },
  {
    path: "forgot-password",
    name: "forgot-password",
    component: () => import("./views/ForgotPasswordView"),
    meta: { public: true, title: "tcf_core.auth.forgot_password.title" },
  },
];
