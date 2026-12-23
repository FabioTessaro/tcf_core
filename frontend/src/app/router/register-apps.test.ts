import { describe, expect, it } from "vitest";

import { defineApp } from "@sdk";

import { appRoutes } from "./register-apps";

const layout = { template: "<div />" };

describe("appRoutes", () => {
  it("gives every app a lazy subtree under its base path (FE-COMP-003)", () => {
    const view = () => Promise.resolve(layout);
    const manifest = defineApp({
      id: "hr",
      title: "hr.app.title",
      icon: "apps",
      basePath: "/hr",
      navigation: [],
      routes: [{ path: "", name: "hr-home", component: view }],
      roles: ["Employee"],
    });
    const [route] = appRoutes([manifest], layout);
    expect(route).toMatchObject({ path: "/hr", component: layout, meta: { roles: ["Employee"] } });
    expect(route?.children).toHaveLength(1);
  });
});

describe("an app's redirects (FE-SHELL-006)", () => {
  const view = () => Promise.resolve(layout);
  const manifest = defineApp({
    id: "hr",
    title: "hr.app.title",
    icon: "apps",
    basePath: "/hr",
    navigation: [],
    routes: [
      { path: "", name: "hr-home", redirect: { name: "hr-leave" } },
      { path: "leave", name: "hr-leave", component: view },
    ],
    roles: ["Employee"],
  });

  async function landing(allowed: boolean): Promise<string> {
    const { createMemoryHistory, createRouter } = await import("vue-router");
    const notFound = { path: "/:pathMatch(.*)*", name: "not-found", component: layout };
    const blocked = (to: { path: string }) => ({
      name: "not-found",
      params: { pathMatch: to.path.split("/").filter(Boolean) },
    });
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [...appRoutes([manifest], layout, (to) => (allowed ? true : blocked(to))), notFound],
    });
    await router.push("/hr");
    return `${String(router.currentRoute.value.name)} ${router.currentRoute.value.path}`;
  }

  it("are followed for a user the app admits", async () => {
    expect(await landing(true)).toBe("hr-leave /hr/leave");
  });

  it("are not followed for anyone else: not found, at the address asked for", async () => {
    expect(await landing(false)).toBe("not-found /hr");
  });
});
