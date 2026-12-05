import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { renderInField, typeInto } from "@tests/utils/field";
import { render } from "@tests/utils/render";

import InputNumber from "./InputNumber.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const inField = (value: number | null, attrs = "") => renderInField(InputNumber, value, attrs);

describe("InputNumber (05.08)", () => {
  it("parses typing and formats on blur; spinbutton aria", async () => {
    const wrapper = render(InputNumber, {
      props: { ariaLabel: "Qty", modelValue: null, suffix: "kg" },
    });
    const input = wrapper.get("input");
    expect(input.attributes("role")).toBe("spinbutton");
    input.element.focus();
    await input.trigger("focus");
    await typeInto(input.element, "1240.5");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([1240.5]);
    await wrapper.setProps({ modelValue: 1240.5 });
    await input.trigger("blur");
    expect(input.element.value).toBe("1,240.5");
    expect(wrapper.emitted("change")).toEqual([[1240.5]]);
    expect(input.attributes("aria-valuetext")).toContain("kg");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("arrows step, Shift by ten, Home and End to the limits", async () => {
    const wrapper = render(InputNumber, {
      props: { ariaLabel: "Qty", modelValue: 5, min: 0, max: 100 },
    });
    const input = wrapper.get("input");
    await input.trigger("keydown", { key: "ArrowUp" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([6]);
    await input.trigger("keydown", { key: "ArrowDown", shiftKey: true });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([0]);
    await input.trigger("keydown", { key: "PageUp" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([15]);
    await input.trigger("keydown", { key: "End" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([100]);
    await input.trigger("keydown", { key: "Home" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([0]);
  });

  it("steppers stop at the limit; out-of-range values are flagged, not clamped", async () => {
    const wrapper = inField(99, ':max="100" stepper="side"');
    const plus = wrapper.findAll(".input-number-button").at(0);
    plus?.element.dispatchEvent(new PointerEvent("pointerdown", { button: 0, cancelable: true }));
    plus?.element.dispatchEvent(new PointerEvent("pointerup"));
    await nextTick();
    expect(wrapper.value).toBe(100);
    wrapper.value = 150;
    await nextTick();
    await nextTick();
    expect(wrapper.get("input").attributes("aria-invalid")).toBe("true");
    expect(wrapper.get(".form-field-error").text()).toContain("100");
  });

  it("unreadable text is an error; the wheel steps only while focused", async () => {
    const wrapper = inField(1);
    const input = wrapper.get("input");
    await input.trigger("wheel", { deltaY: -1 });
    expect(wrapper.value).toBe(1);
    await input.trigger("focus");
    await input.trigger("wheel", { deltaY: -1 });
    expect(wrapper.value).toBe(2);
    await typeInto(input.element, "abc");
    await nextTick();
    expect(input.attributes("aria-invalid")).toBe("true");
    await input.trigger("keydown", { key: "Enter" });
    expect(input.element.value).toBe("abc");
  });

  it("read-only shows no steppers", () => {
    const wrapper = render(InputNumber, {
      props: { ariaLabel: "Qty", modelValue: 3, readonly: true, stepper: "stacked" },
    });
    expect(wrapper.find(".input-number-arrow").exists()).toBe(false);
  });
});
