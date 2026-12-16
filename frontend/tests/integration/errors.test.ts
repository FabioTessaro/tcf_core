// errors (guide 401, FE-CLI-002, 003, CT-ERR): the server's error envelope
// becomes the translated message of its code, field errors show on their
// fields, and an unknown code falls back to its area's generic message, then
// to core's.
import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { authFailure } from "@tests/mocks/handlers/auth";
import { server } from "@tests/mocks/server";
import { mountPortal, resetPortal } from "@tests/utils/portal";
import { fakeMatchMedia } from "@tests/utils/render";

import { errorMessages } from "@shared/frappe";

vi.mock("virtual:portal-registry", () => ({ apps: [], locales: [] }));

const errors = errorMessages.en?.errors as unknown as {
  core: {
    internal: string;
    validation_failed: string;
    auth: { _generic: string; account_locked: string };
    field: { invalid_format: string };
  };
};

enableAutoUnmount(afterEach);
beforeEach(() => vi.stubGlobal("matchMedia", fakeMatchMedia().matchMedia));
afterEach(() => {
  resetPortal();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

async function signInWith(code: string, status: number, extra = {}) {
  server.use(authFailure("login", code, status, extra));
  const { wrapper } = await mountPortal("/login");
  await wrapper.get("input[type=email]").setValue("ada@example.com");
  await wrapper.get("input[autocomplete=current-password]").setValue("secret");
  await wrapper.get("form").trigger("submit");
  await flushPromises();
  return wrapper;
}

describe("errors", () => {
  it("shows the message of the code, with its parameters", async () => {
    const wrapper = await signInWith("core.auth.account_locked", 403, { params: { minutes: 10 } });
    expect(wrapper.get("[role=alert]").text()).toContain(
      errors.core.auth.account_locked.replace("{minutes}", "10"),
    );
    expect(wrapper.text()).not.toContain("server text");
  });

  it("shows field errors on their fields, instead of the general message", async () => {
    const wrapper = await signInWith("core.validation_failed", 422, {
      fields: [{ field: "email", code: "core.field.invalid_format", params: {} }],
    });
    const field = wrapper.get("input[type=email]");
    const described = field.attributes("aria-describedby") ?? "";
    const help = described
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ");
    expect(help).toContain(errors.core.field.invalid_format);
    expect(wrapper.text()).not.toContain(errors.core.validation_failed);
  });

  it("falls back to the area's generic message for an unknown code", async () => {
    const wrapper = await signInWith("core.auth.brand_new", 401);
    expect(wrapper.get("[role=alert]").text()).toContain(errors.core.auth._generic);
  });

  it("falls back to core's message for an unknown area", async () => {
    const wrapper = await signInWith("hr.leave.brand_new", 400);
    expect(wrapper.get("[role=alert]").text()).toContain(errors.core.internal);
  });
});
