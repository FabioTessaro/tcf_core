import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";

import RadioButton from "./RadioButton.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

describe("RadioButton (05.15)", () => {
  it("alone: a native radio labelled by its row, emitting its own value", async () => {
    const wrapper = render(RadioButton, {
      props: { value: 3, label: "Three", modelValue: null, name: "count" },
    });
    const input = wrapper.get("input");
    expect(input.attributes("type")).toBe("radio");
    expect(input.attributes("name")).toBe("count");
    expect((input.element as HTMLInputElement).checked).toBe(false);
    await input.setValue(true);
    expect(wrapper.emitted("update:modelValue")).toEqual([[3]]);
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("checked when the model holds its value; a description describes it", () => {
    const wrapper = render(RadioButton, {
      props: { value: "high", label: "High", description: "Paged at once", modelValue: "high" },
    });
    const input = wrapper.get("input");
    expect((input.element as HTMLInputElement).checked).toBe(true);
    expect(wrapper.attributes("data-checked")).toBeDefined();
    expect(wrapper.get(`#${input.attributes("aria-describedby")}`).text()).toBe("Paged at once");
  });

  it("disabled: the input is disabled and the row marked", () => {
    const wrapper = render(RadioButton, { props: { value: 1, label: "One", disabled: true } });
    expect(wrapper.get("input").attributes("disabled")).toBeDefined();
    expect(wrapper.attributes("data-disabled")).toBeDefined();
  });
});
