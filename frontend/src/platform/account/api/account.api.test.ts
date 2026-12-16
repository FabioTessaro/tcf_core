import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@tests/mocks/server";

import { setLanguage, setPreferences } from "./account.api";

describe("account api", () => {
  it("posts the language to set_language", async () => {
    let body: unknown;
    server.use(
      http.post("/api/method/tcf_core.account.api.set_language", async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ message: null });
      }),
    );
    await setLanguage({ code: "it" });
    expect(body).toEqual({ code: "it" });
  });

  it("posts preferences to set_preferences (FE-SDK-004)", async () => {
    let body: unknown;
    server.use(
      http.post("/api/method/tcf_core.account.api.set_preferences", async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ message: null });
      }),
    );
    await setPreferences({ "tcf_core.a.b": 1, "tcf_core.a.c": null });
    expect(body).toEqual({ values: { "tcf_core.a.b": 1, "tcf_core.a.c": null } });
  });
});
