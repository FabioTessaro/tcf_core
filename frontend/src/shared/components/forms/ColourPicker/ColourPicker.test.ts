import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { renderInField, typeInto } from "@tests/utils/field";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import ColourPicker from "./ColourPicker.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const swatches = [
  { value: "#2450D6", label: "Blue" },
  { value: "#D62450", label: "Red" },
  { value: "#24D650", label: "Green" },
];
const flush = async () => {
  await nextTick();
  await nextTick();
};

describe("ColourPicker (05.24)", () => {
  it("swatches are a radiogroup; arrows choose the next", async () => {
    const wrapper = render(ColourPicker, {
      props: { ariaLabel: "Tag colour", swatches, modelValue: "#2450d6" },
    });
    const radios = wrapper.findAll("[role=radio]");
    expect(radios.map((radio) => radio.attributes("aria-checked"))).toEqual([
      "true",
      "false",
      "false",
    ]);
    await radios.at(0)?.trigger("keydown", { key: "ArrowLeft" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["#24D650"]);
    await radios.at(1)?.trigger("click");
    expect(wrapper.emitted("change")?.at(-1)).toEqual(["#D62450"]);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("the free picker: area and hue by keys, hex and RGB inputs", async () => {
    const wrapper = render(ColourPicker, {
      props: { ariaLabel: "Chart colour", swatches, custom: true, modelValue: "#FF0000" },
    });
    const [area, hue] = wrapper.findAll(".colour-panel [role=slider]");
    await area?.trigger("keydown", { key: "Home" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["#FFFFFF"]);
    await area?.trigger("keydown", { key: "End" });
    await area?.trigger("keydown", { key: "PageDown" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["#000000"]);
    await area?.trigger("keydown", { key: "PageUp" });
    await hue?.trigger("keydown", { key: "ArrowRight", shiftKey: true });
    await hue?.trigger("keydown", { key: "ArrowUp" });
    expect(hue?.attributes("aria-valuenow")).toBe("11");
    const hex = wrapper.get(".colour-panel-input");
    await typeInto(hex.element as HTMLInputElement, "zz");
    await hex.trigger("blur");
    expect(wrapper.text()).toContain(tk("common.form.colour.invalid"));
    await typeInto(hex.element as HTMLInputElement, "00ff00");
    await hex.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["#00FF00"]);
    await wrapper.setProps({ modelValue: "#00FF00" });
    await wrapper.get(".colour-panel-format").trigger("click");
    const red = wrapper.get("input[aria-label=Red]");
    (red.element as HTMLInputElement).value = "300";
    await red.trigger("change");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["#FFFF00"]);
  });

  it("field: typed hex, an error when unreadable, the popover", async () => {
    const wrapper = renderInField(
      ColourPicker,
      null,
      'display="field" contrast :swatches="swatches"',
      "Colour",
      {
        swatches,
      },
    );
    const input = wrapper.get("input");
    await typeInto(input.element, "2450d6");
    await input.trigger("blur");
    expect(wrapper.value).toBe("#2450D6");
    await flush();
    expect(wrapper.get(".colour-picker-contrast").text()).toContain(": 1 on white");
    await typeInto(input.element, "nope");
    await input.trigger("keydown", { key: "Enter" });
    await flush();
    expect(wrapper.get(".form-field-error").text()).toContain(tk("common.form.colour.invalid"));
    const open = wrapper.get(".colour-picker-open");
    await open.trigger("click");
    await flush();
    expect(open.attributes("aria-expanded")).toBe("true");
    document.querySelectorAll<HTMLElement>(".field-panel [role=radio]").item(1).click();
    await flush();
    expect(wrapper.value).toBe("#D62450");
    expect(open.attributes("aria-expanded")).toBe("false");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("compact: a swatch button that names the colour", async () => {
    const wrapper = render(ColourPicker, {
      props: {
        ariaLabel: "Colour",
        display: "compact",
        swatches,
        modelValue: "#D62450",
        name: "colour",
      },
    });
    const button = wrapper.get(".colour-picker-compact");
    expect(button.attributes("aria-label")).toBe("Colour: Red");
    expect(wrapper.get("input[type=hidden]").attributes("value")).toBe("#D62450");
    await button.trigger("click");
    await flush();
    expect(button.attributes("aria-expanded")).toBe("true");
    (button.element as HTMLElement).focus();
    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await flush();
    expect(button.attributes("aria-expanded")).toBe("false");
  });
});
