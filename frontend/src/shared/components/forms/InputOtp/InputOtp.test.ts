import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { typeInto } from "@tests/utils/field";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import InputOtp from "./InputOtp.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

describe("InputOtp (05.10)", () => {
  it("is one input drawn as boxes, grouped by three", async () => {
    const wrapper = render(InputOtp, { props: { ariaLabel: "Code", modelValue: "12" } });
    const input = wrapper.get("input");
    expect(input.attributes("autocomplete")).toBe("one-time-code");
    expect(input.attributes("inputmode")).toBe("numeric");
    expect(wrapper.findAll(".input-otp-box")).toHaveLength(6);
    expect(wrapper.findAll(".input-otp-separator")).toHaveLength(1);
    expect(wrapper.findAll(".input-otp-box").at(1)?.text()).toBe("2");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("drops what the mode refuses and emits complete on the last character", async () => {
    const wrapper = render(InputOtp, { props: { ariaLabel: "Code", modelValue: "" } });
    const input = wrapper.get("input").element;
    await typeInto(input, "12a 34-56", "insertFromPaste");
    expect(input.value).toBe("123456");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["123456"]);
    expect(wrapper.emitted("complete")).toEqual([["123456"]]);
  });

  it("alphanumeric codes are upper-cased; verifying and verified are said", async () => {
    const wrapper = render(InputOtp, {
      props: { ariaLabel: "Code", modelValue: "", mode: "alphanumeric", length: 4 },
    });
    await typeInto(wrapper.get("input").element, "ab1c");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["AB1C"]);
    await wrapper.setProps({ verifying: true });
    expect(wrapper.get("[role=status]").text()).toContain("Verifying code");
    expect(wrapper.find(".input-otp-progress").exists()).toBe(true);
    await wrapper.setProps({ verifying: false, verified: true });
    expect(wrapper.get("[role=status]").text()).toContain(tk("common.form.otp.verified"));
  });
});
