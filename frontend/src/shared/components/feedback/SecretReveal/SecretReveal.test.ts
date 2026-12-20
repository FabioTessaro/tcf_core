import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import SecretReveal from "./SecretReveal.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

const props = {
  label: "API secret",
  value: "s3cr3t-value", // gitleaks:allow (synthetic)
  identifier: { label: "API key", value: "key-1" },
};

function clipboard(write: () => Promise<void>) {
  const writeText = vi.fn(write);
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  return writeText;
}

describe("SecretReveal (BE-API-011)", () => {
  it("warns that the secret is shown once and shows it with its key", async () => {
    const wrapper = render(SecretReveal, { props });
    expect(wrapper.text()).toContain(tk("common.secretReveal.warning"));
    expect(wrapper.get("[data-kind=secret]").text()).toBe("s3cr3t-value");
    expect(wrapper.get("[data-kind=identifier]").text()).toBe("key-1");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("copies the secret and says so", async () => {
    const writeText = clipboard(() => Promise.resolve());
    const wrapper = render(SecretReveal, { props });
    await wrapper.get("button").trigger("click");
    await flushPromises();
    expect(writeText).toHaveBeenCalledWith("s3cr3t-value");
    expect(wrapper.get("button").text()).toBe(tk("common.secretReveal.copied"));
    expect(wrapper.emitted("copied")).toHaveLength(1);
  });

  it("asks to copy by hand when the clipboard refuses", async () => {
    clipboard(() => Promise.reject(new Error("denied")));
    const wrapper = render(SecretReveal, { props });
    await wrapper.get("button").trigger("click");
    await flushPromises();
    expect(wrapper.text()).toContain(tk("common.secretReveal.copy_failed"));
    expect(wrapper.emitted("copied")).toBeUndefined();
  });
});
