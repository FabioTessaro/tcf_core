import { flushPromises } from "@vue/test-utils";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { appsHandler } from "@tests/mocks/handlers/launcher";
import { server } from "@tests/mocks/server";
import { renderTemplate } from "@tests/utils/render";

import { useApps } from "./useApps";

const app = (id: string) => ({ id, title: `${id}.title`, icon: "apps", route: `/${id}` });

function harness(built: { id: string }[]) {
  let state!: ReturnType<typeof useApps>;
  renderTemplate("<p />", {}, () => {
    state = useApps(built);
    return {};
  });
  return state;
}

describe("useApps (CT-REG-002)", () => {
  it("shows the intersection of the server's list and the build, in the server's order", async () => {
    server.use(appsHandler([app("hr"), app("crm"), app("not_built")], ["crm"]));
    const state = harness([{ id: "crm" }, { id: "hr" }, { id: "permitted_elsewhere" }]);
    expect(state.loading.value).toBe(true);
    await flushPromises();
    expect(state.apps.value.map((a) => a.id)).toEqual(["hr", "crm"]);
    expect(state.recentIds.value).toEqual(["crm"]);
    expect(state.loading.value).toBe(false);
  });

  it("reports a failure and loads again on retry", async () => {
    server.use(
      http.get("/api/method/tcf_core.launcher.api.list_apps", () =>
        HttpResponse.json({ error: { code: "core.generic", params: {} } }, { status: 500 }),
      ),
    );
    const state = harness([{ id: "hr" }]);
    await flushPromises();
    expect(state.failed.value).toBe(true);
    server.use(appsHandler([app("hr")]));
    await state.load();
    expect(state.failed.value).toBe(false);
    expect(state.apps.value).toHaveLength(1);
  });
});
