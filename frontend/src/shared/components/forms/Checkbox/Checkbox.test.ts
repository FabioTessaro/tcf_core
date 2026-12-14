import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { render } from "@tests/utils/render";

import Checkbox from "./Checkbox.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

describe("Checkbox (05.14)", () => {
  it("toggles a boolean through the native input", async () => {
    const wrapper = render(Checkbox, {
      props: { label: "Send a copy", description: "To the requester", modelValue: false },
    });
    const input = wrapper.get("input");
    expect(input.attributes("type")).toBe("checkbox");
    expect(input.attributes("aria-describedby")).toBe(
      wrapper.get(".checkbox-description").attributes("id"),
    );
    await input.setValue(true);
    expect(wrapper.emitted("update:modelValue")).toEqual([[true]]);
    expect(wrapper.emitted("change")).toEqual([[true]]);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("with a value, adds to and removes from an array", async () => {
    const wrapper = render(Checkbox, {
      props: { label: "Inlet", value: "inlet", modelValue: ["outlet"] },
    });
    expect(wrapper.get("input").element.checked).toBe(false);
    await wrapper.get("input").setValue(true);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["outlet", "inlet"]]);
    await wrapper.setProps({ modelValue: ["outlet", "inlet"] });
    expect(wrapper.get("input").element.checked).toBe(true);
    await wrapper.get("input").setValue(false);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["outlet"]]);
  });

  it("indeterminate is the mixed state", async () => {
    const wrapper = render(Checkbox, {
      props: { label: "All", indeterminate: true, modelValue: false },
    });
    await nextTick();
    expect(wrapper.get("input").element.indeterminate).toBe(true);
    await wrapper.setProps({ indeterminate: false });
    expect(wrapper.get("input").element.indeterminate).toBe(false);
  });
});
