import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";

import SelectButton from "./SelectButton.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const options = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week", disabled: true },
  { value: "month", label: "Month" },
];

describe("SelectButton (05.18)", () => {
  it("single is a radiogroup with one tab stop; arrows skip disabled and wrap", async () => {
    const wrapper = render(SelectButton, {
      props: { ariaLabel: "Range", options, modelValue: "day" },
    });
    expect(wrapper.get(".select-button").attributes("role")).toBe("radiogroup");
    const buttons = wrapper.findAll("button");
    expect(buttons.map((button) => button.attributes("tabindex"))).toEqual(["0", "-1", "-1"]);
    expect(buttons.at(0)?.attributes("aria-checked")).toBe("true");
    await buttons.at(0)?.trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["month"]);
    expect(document.activeElement).toBe(buttons.at(2)?.element);
    await wrapper.setProps({ modelValue: "month" });
    await buttons.at(2)?.trigger("keydown", { key: "ArrowDown" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["day"]);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("clicking the chosen one keeps it", async () => {
    const wrapper = render(SelectButton, {
      props: { ariaLabel: "Range", options, modelValue: "day" },
    });
    await wrapper.findAll("button").at(0)?.trigger("click");
    await wrapper.findAll("button").at(1)?.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("multiple is a group of pressed buttons", async () => {
    const wrapper = render(SelectButton, {
      props: { ariaLabel: "Days", options, multiple: true, modelValue: ["day"], look: "subtle" },
    });
    expect(wrapper.get(".select-button").attributes("role")).toBe("group");
    const buttons = wrapper.findAll("button");
    expect(buttons.at(0)?.attributes("aria-pressed")).toBe("true");
    await buttons.at(2)?.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["day", "month"]]);
    await buttons.at(0)?.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([[]]);
    await buttons.at(0)?.trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.emitted("update:modelValue")).toHaveLength(2);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });
});
