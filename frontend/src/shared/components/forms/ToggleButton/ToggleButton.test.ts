import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";

import ToggleButton from "./ToggleButton.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

describe("ToggleButton (05.17)", () => {
  it("is pressed or not", async () => {
    const wrapper = render(ToggleButton, {
      props: { label: "Bold", icon: "check", modelValue: false },
    });
    const button = wrapper.get("button");
    expect(button.attributes("aria-pressed")).toBe("false");
    await button.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([[true]]);
    expect(wrapper.emitted("change")).toEqual([[true]]);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("a label that swaps says the state instead of aria-pressed", async () => {
    const wrapper = render(ToggleButton, {
      props: { label: "Follow", onLabel: "Following", modelValue: true },
    });
    expect(wrapper.get("button").attributes("aria-pressed")).toBeUndefined();
    expect(wrapper.text()).toContain("Following");
  });

  it("icon only keeps its name; disabled does nothing", async () => {
    const wrapper = render(ToggleButton, {
      props: { label: "Pin", icon: "check", iconOnly: true, disabled: true, modelValue: false },
    });
    expect(wrapper.get("button").attributes("aria-label")).toBe("Pin");
    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });
});
