import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";

import FieldBox from "./FieldBox.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const control = `<input id="part" class="field-box-input" aria-label="Part" />`;

function box(props: Record<string, unknown> = {}) {
  return render(FieldBox, { props: { id: "part", ...props }, slots: { default: control } });
}

describe("FieldBox (05.04)", () => {
  it("carries size, variant and states as data attributes", () => {
    const wrapper = box({ size: "l", variant: "subtle", invalid: true, readonly: true });
    expect(wrapper.attributes("data-size")).toBe("l");
    expect(wrapper.attributes("data-variant")).toBe("subtle");
    expect(wrapper.attributes("data-invalid")).toBeDefined();
    expect(wrapper.attributes("data-readonly")).toBeDefined();
    expect(wrapper.attributes("data-disabled")).toBeUndefined();
  });

  it("a press on the box focuses the control, not on disabled boxes", async () => {
    const wrapper = box({ prefix: "https://" });
    await wrapper.get(".field-box-affix").trigger("pointerdown");
    expect(document.activeElement).toBe(wrapper.get("input").element);
    (document.activeElement as HTMLElement).blur();
    await wrapper.setProps({ disabled: true });
    await wrapper.get(".field-box-affix").trigger("pointerdown");
    expect(document.activeElement).not.toBe(wrapper.get("input").element);
  });

  it("a float label sits in the outline's notch and names the control", () => {
    const wrapper = box({ label: "Part", labelPosition: "float", required: true });
    expect(wrapper.attributes("data-frame")).toBe("float-border");
    expect(wrapper.get("legend").text()).toBe("Part *");
    expect(wrapper.get("label").attributes("for")).toBe("part");
    expect(
      box({ label: "Part", labelPosition: "float", variant: "subtle" }).attributes("data-frame"),
    ).toBe("float-inside");
    // Subtle: every placement sits inside, so the spacing to the underline is one.
    expect(
      box({
        label: "Part",
        labelPosition: "float",
        floatPlacement: "above",
        variant: "subtle",
      }).attributes("data-frame"),
    ).toBe("float-inside");
  });

  it("the clear button shows while filled, emits clear and keeps focus in the field", async () => {
    const wrapper = box({ clearable: true, clearLabel: "Clear part" });
    expect(wrapper.find(".field-box-clear").exists()).toBe(false);
    await wrapper.setProps({ filled: true });
    const clear = wrapper.get(".field-box-clear");
    expect(clear.attributes("aria-label")).toBe("Clear part");
    await clear.trigger("click");
    expect(wrapper.emitted("clear")).toHaveLength(1);
    expect(document.activeElement).toBe(wrapper.get("input").element);
    await wrapper.setProps({ readonly: true });
    expect(wrapper.find(".field-box-clear").exists()).toBe(false);
  });

  it("affixes, a decorative spinner and a status icon", async () => {
    const wrapper = box({ prefix: "€", suffix: "N·m", loading: true, status: "danger" });
    expect(wrapper.findAll(".field-box-affix").map((affix) => affix.text())).toEqual(["€", "N·m"]);
    expect(wrapper.get(".field-box-spinner").attributes("aria-label")).toBeUndefined();
    expect(wrapper.get(".field-box-status").attributes("data-status")).toBe("danger");
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });
});
