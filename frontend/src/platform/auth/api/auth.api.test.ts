import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@tests/mocks/server";

import { login, logout, requestPasswordReset } from "./auth.api";

const api = "/api/method/tcf_core.auth.api";

describe("auth api (BE-API-022, FE-CLI-005)", () => {
  it("posts each call to its endpoint with its data", async () => {
    const seen: [string, unknown][] = [];
    for (const method of ["login", "logout", "request_password_reset"]) {
      server.use(
        http.post(`${api}.${method}`, async ({ request }) => {
          const body = await request.text();
          seen.push([method, body ? JSON.parse(body) : null]);
          return HttpResponse.json({ message: null });
        }),
      );
    }
    await login({ email: "a@b.c", password: "pw" });
    await requestPasswordReset({ email: "a@b.c" });
    await logout();
    expect(seen).toEqual([
      ["login", { email: "a@b.c", password: "pw" }],
      ["request_password_reset", { email: "a@b.c" }],
      ["logout", null],
    ]);
  });
});
