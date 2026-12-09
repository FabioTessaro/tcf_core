import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import InputText from "./InputText.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

const typeInto = async (input: HTMLInputElement, value: string, inputType = "insertText") => {
  input.value = value;
  input.dispatchEvent(new InputEvent("input", { inputType }));
  await nextTick();
};

describe("InputText (05.04, 05.13)", () => {
  it("emits typing, and one change on blur", async () => {
    const wrapper = render(InputText, { props: { ariaLabel: "Part", modelValue: "" } });
    const input = wrapper.get("input");
    input.element.focus();
    await typeInto(input.element, "INL");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["INL"]);
    await wrapper.setProps({ modelValue: "INL" });
    await input.trigger("blur");
    await input.trigger("blur");
    expect(wrapper.emitted("change")).toEqual([["INL"]]);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("the clear button empties it; Escape clears a search", async () => {
    const wrapper = render(InputText, {
      props: { ariaLabel: "Search", type: "search", clearable: true, modelValue: "plenum" },
    });
    expect(wrapper.get("input").attributes("autocomplete")).toBe("off");
    expect(wrapper.get("input").attributes("inputmode")).toBe("search");
    await wrapper.get(".field-box-clear").trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([""]);
    expect(wrapper.emitted("clear")).toHaveLength(1);
    await wrapper.setProps({ modelValue: "inlet" });
    await wrapper.get("input").trigger("keydown", { key: "Escape" });
    expect(wrapper.emitted("clear")).toHaveLength(2);
  });

  it("a key filter drops characters and hints after three blocked keys", async () => {
    vi.useFakeTimers();
    const wrapper = render(InputText, {
      props: { ariaLabel: "Qty", keyFilter: "integer", modelValue: "" },
    });
    const input = wrapper.get("input").element;
    expect(input.getAttribute("inputmode")).toBe("numeric");
    await typeInto(input, "1a");
    await typeInto(input, "1b");
    expect(wrapper.find(".input-text-hint").exists()).toBe(false);
    await typeInto(input, "1c");
    expect(wrapper.get(".input-text-hint").text()).toContain(tk("common.form.keyFilter.integer"));
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["1"]);
    vi.advanceTimersByTime(2500);
    await nextTick();
    await nextTick();
    expect(wrapper.find(".input-text-hint").exists()).toBe(false);
  });

  it("codes are mono with spellcheck off; a counter needs maxlength", async () => {
    const wrapper = render(InputText, {
      props: {
        ariaLabel: "Serial",
        mono: true,
        chars: 12,
        maxlength: 12,
        counter: true,
        modelValue: "SN",
      },
    });
    expect(wrapper.get(".field-box").attributes("data-mono")).toBeDefined();
    expect(wrapper.get("input").attributes("spellcheck")).toBe("false");
    expect(wrapper.get(".field-box").attributes("style")).toContain("12ch");
  });

  it("prefix, suffix, icon, loading and status draw in the box", async () => {
    const wrapper = render(InputText, {
      props: {
        ariaLabel: "Price",
        prefix: "€",
        suffix: "/kg",
        icon: "search",
        loading: true,
        status: "success",
      },
    });
    expect(wrapper.text()).toContain("€");
    expect(wrapper.text()).toContain("/kg");
    expect(wrapper.find(".field-box-icon").exists()).toBe(true);
    expect(wrapper.find(".field-box-status[data-status='success']").exists()).toBe(true);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("a press on the box focuses the input", async () => {
    const wrapper = render(InputText, { props: { ariaLabel: "Part" } });
    wrapper
      .get(".field-box")
      .element.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(wrapper.get("input").element);
    (wrapper.vm as unknown as { focus: () => void }).focus();
  });
});
