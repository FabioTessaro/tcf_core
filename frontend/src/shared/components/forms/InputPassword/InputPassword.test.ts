import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { renderInField, typeInto } from "@tests/utils/field";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import InputPassword from "./InputPassword.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

describe("InputPassword (05.09)", () => {
  it("masks, and the toggle reveals with aria-pressed", async () => {
    const wrapper = render(InputPassword, { props: { ariaLabel: "Password", modelValue: "" } });
    const input = wrapper.get("input");
    expect(input.attributes("type")).toBe("password");
    await typeInto(input.element, "hunter2");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["hunter2"]);
    const toggle = wrapper.get(".input-password-toggle");
    expect(toggle.attributes("aria-pressed")).toBe("false");
    await toggle.trigger("click");
    expect(input.attributes("type")).toBe("text");
    expect(toggle.attributes("aria-pressed")).toBe("true");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("says Caps Lock while focused", async () => {
    const wrapper = render(InputPassword, { props: { ariaLabel: "Password", modelValue: "" } });
    const input = wrapper.get("input");
    await input.trigger("focus");
    const event = new KeyboardEvent("keydown", { key: "A", modifierCapsLock: true });
    input.element.dispatchEvent(event);
    await nextTick();
    expect(wrapper.text()).toContain(tk("common.form.password.capsLock"));
    await input.trigger("blur");
    expect(wrapper.text()).not.toContain(tk("common.form.password.capsLock"));
  });

  it("rules tick live and the meter reads its level", async () => {
    const wrapper = render(InputPassword, {
      props: {
        ariaLabel: "New password",
        autocomplete: "new-password",
        meter: true,
        modelValue: "abc",
        rules: [{ label: "12 characters", test: (value: string) => value.length >= 12 }],
      },
    });
    expect(wrapper.get(".input-password-rule").attributes("data-met")).toBeUndefined();
    await wrapper.setProps({ modelValue: "correct horse battery" });
    expect(wrapper.get(".input-password-rule").attributes("data-met")).toBeDefined();
    expect(wrapper.get(".input-password-level").text()).toMatch(/Strength/);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("a confirmation errs on blur when it differs, and marks a match", async () => {
    const wrapper = renderInField(InputPassword, "abc", 'matches="abcd"');
    await wrapper.get("input").trigger("blur");
    await nextTick();
    expect(wrapper.get(".form-field-error").text()).toBe(tk("common.form.password.mismatch"));
    wrapper.value = "abcd";
    await nextTick();
    await nextTick();
    expect(wrapper.find(".form-field-error").exists()).toBe(false);
    expect(wrapper.find(".field-box-status[data-status='success']").exists()).toBe(true);
  });
});
