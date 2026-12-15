import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { server } from "@tests/mocks/server";

import { useSignOut } from "./useSignOut";

describe("useSignOut", () => {
  it("ends the session, then goes to sign in", async () => {
    const go = vi.fn();
    const { signOut, pending } = useSignOut(go);
    const done = signOut("/portal/login");
    expect(pending.value).toBe(true);
    await done;
    expect(go).toHaveBeenCalledWith("/portal/login");
  });

  it("goes to sign in even when the session had already ended", async () => {
    server.use(
      http.post("/api/method/tcf_core.auth.api.logout", () =>
        HttpResponse.json(
          {
            error: {
              code: "core.session_expired",
              params: {},
              message: "",
              fields: [],
              trace_id: "t",
            },
          },
          { status: 401 },
        ),
      ),
    );
    const go = vi.fn();
    await useSignOut(go)
      .signOut("/portal/login")
      .catch(() => undefined);
    expect(go).toHaveBeenCalledWith("/portal/login");
  });
});
