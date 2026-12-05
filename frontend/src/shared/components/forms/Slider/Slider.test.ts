import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";

import Slider from "./Slider.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

describe("Slider (05.25)", () => {
  it("is a slider: arrows by a step, Shift by ten, Home and End", async () => {
    const wrapper = render(Slider, {
      props: {
        ariaLabel: "Volume",
        modelValue: 50,
        format: (value: number) => `${value} %`,
        labels: true,
      },
    });
    const thumb = wrapper.get("[role=slider]");
    expect(thumb.attributes("aria-valuenow")).toBe("50");
    expect(thumb.attributes("aria-valuetext")).toBe("50 %");
    await thumb.trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([51]);
    expect(wrapper.emitted("change")?.at(-1)).toEqual([51]);
    await thumb.trigger("keydown", { key: "ArrowDown", shiftKey: true });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([40]);
    await thumb.trigger("keydown", { key: "End" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([100]);
    await thumb.trigger("keydown", { key: "PageDown" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([40]);
    await thumb.trigger("keydown", { key: "Tab" });
    expect(wrapper.emitted("update:modelValue")).toHaveLength(4);
    expect(wrapper.get(".slider-labels").text()).toContain("100 %");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("a range has a minimum and a maximum thumb that cannot cross", async () => {
    const wrapper = render(Slider, {
      props: { ariaLabel: "Price", modelValue: [20, 30], step: 5 },
    });
    const [low, high] = wrapper.findAll("[role=slider]");
    expect(low?.attributes("aria-label")).toBe("Price Minimum");
    expect(low?.attributes("aria-valuemax")).toBe("30");
    expect(high?.attributes("aria-valuemin")).toBe("20");
    await low?.trigger("keydown", { key: "ArrowRight", shiftKey: true });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([[30, 30]]);
    await high?.trigger("keydown", { key: "Home" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([[20, 20]]);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("ticks mark the chosen part; disabled ignores the keys", async () => {
    const wrapper = render(Slider, {
      props: {
        ariaLabel: "Level",
        modelValue: 2,
        min: 0,
        max: 4,
        ticks: true,
        disabled: true,
        orientation: "vertical",
      },
    });
    expect(wrapper.findAll(".slider-tick")).toHaveLength(5);
    expect(wrapper.findAll(".slider-tick[data-on]")).toHaveLength(3);
    const thumb = wrapper.get("[role=slider]");
    expect(thumb.attributes("tabindex")).toBe("-1");
    expect(thumb.attributes("style")).toContain("bottom: 50%");
    await thumb.trigger("keydown", { key: "ArrowUp" });
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });
});
