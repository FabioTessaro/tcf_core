import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { renderInField, typeInto } from "@tests/utils/field";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import InputMask from "./InputMask.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

describe("InputMask (05.12)", () => {
  it("places literals as you type and stores the raw value", async () => {
    const wrapper = render(InputMask, {
      props: { ariaLabel: "Part", mask: "TCF-AAA-9999", modelValue: "" },
    });
    const input = wrapper.get("input");
    await input.trigger("focus");
    await typeInto(input.element, "inl");
    expect(input.element.value).toBe("TCF-INL-");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["INL"]);
    expect(wrapper.find(".input-mask-ghost").text()).toContain("____");
    await typeInto(input.element, "TCF-INL-0420");
    expect(wrapper.emitted("complete")).toEqual([["INL0420"]]);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("keepLiterals stores the masked text; showComplete marks success", async () => {
    const wrapper = render(InputMask, {
      props: {
        ariaLabel: "Date",
        mask: "99/99/9999",
        keepLiterals: true,
        showComplete: true,
        modelValue: "",
      },
    });
    await typeInto(wrapper.get("input").element, "05122026");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["05/12/2026"]);
    await wrapper.setProps({ modelValue: "05/12/2026" });
    expect(wrapper.find(".field-box-status[data-status='success']").exists()).toBe(true);
  });

  it("an incomplete value is an error on blur", async () => {
    const wrapper = renderInField(InputMask, "", 'mask="99/99/9999"', "Date");
    const input = wrapper.get("input");
    await typeInto(input.element, "0512");
    await input.trigger("blur");
    await nextTick();
    expect(wrapper.get(".form-field-error").text()).toContain(
      tk("common.form.mask.incomplete", { label: "Date" }),
    );
    await typeInto(input.element, "05/12/2026");
    await nextTick();
    expect(wrapper.find(".form-field-error").exists()).toBe(false);
  });
});
